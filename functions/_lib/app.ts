// Server for Silly Point. Runs on Cloudflare Pages Functions and, in development, inside Vite.
import bank from './bank.json';
import type { Question, Round, Host } from '../../shared/types';
import { isDayKey, utcDayKey, addDays, daysBetween, roundNumber } from '../../shared/days';
import { MAX_SCORE } from '../../shared/score';

export interface Env {
  LAUNCH_DATE?: string; // first day of play, YYYY-MM-DD
  SITE_URL?: string; // https://example.com, no trailing slash
  TOKEN_SECRET?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_PRICE_MONTHLY?: string;
  STRIPE_PRICE_YEARLY?: string;
  PRICE_LABEL_MONTHLY?: string;
  PRICE_LABEL_YEARLY?: string;
  TRIAL_DAYS?: string;
  RESEND_API_KEY?: string;
  MAIL_FROM?: string;
  DB?: D1Like;
}
export interface D1Like {
  prepare(sql: string): { bind(...v: unknown[]): { run(): Promise<unknown>; all<T = unknown>(): Promise<{ results: T[] }> } };
}

type Bank = { questions: Record<string, Question>; days: string[][]; hosts: Record<string, Host> };
const B = bank as unknown as Bank;
const DEFAULT_LAUNCH = '2026-12-21';
const FREE_PAST_DAYS = 1; // free players can also play yesterday

const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
const err = (status: number, error: string) => json({ error }, status);

export function launchOf(env: Env) {
  return isDayKey(env.LAUNCH_DATE) ? env.LAUNCH_DATE : DEFAULT_LAUNCH;
}

export function roundFor(env: Env, date: string): Round {
  const n = roundNumber(launchOf(env), date);
  const ids = B.days[(((n - 1) % B.days.length) + B.days.length) % B.days.length];
  return { number: n, date, host: B.hosts[String(n)], questions: ids.map((id) => B.questions[id]) };
}

// ---------- tokens (HMAC-SHA256, compact) ----------
const enc = new TextEncoder();
const b64u = (buf: ArrayBuffer | Uint8Array) => {
  const s = btoa(String.fromCharCode(...new Uint8Array(buf as ArrayBuffer)));
  return s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromB64u = (s: string) => atob(s.replace(/-/g, '+').replace(/_/g, '/'));
async function hmac(secret: string, data: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}
export interface TokenBody { k: 'pro' | 'restore'; c: string; exp: number }
export async function signToken(env: Env, body: TokenBody) {
  if (!env.TOKEN_SECRET) throw new Error('TOKEN_SECRET is not set');
  const p = b64u(enc.encode(JSON.stringify(body)));
  return `${p}.${await hmac(env.TOKEN_SECRET, p)}`;
}
export async function readToken(env: Env, token: unknown, kind: TokenBody['k'], graceSec = 0): Promise<TokenBody | null> {
  if (!env.TOKEN_SECRET || typeof token !== 'string' || !token.includes('.')) return null;
  const [p, sig] = token.split('.');
  if (sig !== (await hmac(env.TOKEN_SECRET, p))) return null;
  try {
    const body = JSON.parse(fromB64u(p)) as TokenBody;
    if (body.k !== kind || body.exp + graceSec < Date.now() / 1000) return null;
    return body;
  } catch {
    return null;
  }
}
const bearer = (req: Request) => (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '') || null;

// ---------- Stripe (REST over fetch, no SDK) ----------
function form(obj: Record<string, unknown>, prefix = '', out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') form(v as Record<string, unknown>, key, out);
    else out.append(key, String(v));
  }
  return out;
}
export async function stripe<T = any>(env: Env, method: 'GET' | 'POST', path: string, params: Record<string, unknown> = {}): Promise<T> {
  if (!env.STRIPE_SECRET_KEY) throw new Error('Stripe is not set up');
  const body = form(params).toString();
  const url = `https://api.stripe.com/v1/${path}${method === 'GET' && body ? `?${body}` : ''}`;
  const res = await fetch(url, {
    method,
    headers: { authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'content-type': 'application/x-www-form-urlencoded', 'stripe-version': '2024-06-20' },
    body: method === 'POST' ? body : undefined,
  });
  const data = (await res.json()) as any;
  if (!res.ok) throw new Error(data?.error?.message || `Stripe ${res.status}`);
  return data as T;
}
const LIVE = new Set(['active', 'trialing', 'past_due']);
async function activeSub(env: Env, customer: string) {
  const subs = await stripe<{ data: any[] }>(env, 'GET', 'subscriptions', { customer, status: 'all', limit: 10 });
  return subs.data.find((s) => LIVE.has(s.status)) || null;
}
async function proTokenFor(env: Env, customer: string, sub: any) {
  // Valid until the paid period ends, plus 3 days slack; the app refreshes it before then.
  const periodEnd = Number(sub.current_period_end || sub.items?.data?.[0]?.current_period_end || 0) || Math.floor(Date.now() / 1000) + 7 * 86400;
  return signToken(env, { k: 'pro', c: customer, exp: periodEnd + 3 * 86400 });
}

// ---------- score stats (D1, optional) ----------
const BUCKET = 50; // 0..1000 in steps of 50
async function recordScore(env: Env, date: string, score: number) {
  if (!env.DB) return null;
  const bucket = Math.floor(Math.min(MAX_SCORE, Math.max(0, score)) / BUCKET);
  await env.DB.prepare('INSERT INTO score_buckets (day, bucket, n) VALUES (?, ?, 1) ON CONFLICT(day, bucket) DO UPDATE SET n = n + 1').bind(date, bucket).run();
  return statsFor(env, date, score);
}
async function statsFor(env: Env, date: string, score?: number) {
  if (!env.DB) return null;
  const { results } = await env.DB.prepare('SELECT bucket, n FROM score_buckets WHERE day = ?').bind(date).all<{ bucket: number; n: number }>();
  const players = results.reduce((a, r) => a + r.n, 0);
  const avg = players ? Math.round(results.reduce((a, r) => a + r.n * (r.bucket * BUCKET + BUCKET / 2), 0) / players) : 0;
  let beat: number | null = null;
  if (score !== undefined && players > 1) {
    const mine = Math.floor(score / BUCKET);
    const below = results.filter((r) => r.bucket < mine).reduce((a, r) => a + r.n, 0);
    const same = results.filter((r) => r.bucket === mine).reduce((a, r) => a + r.n, 0);
    beat = Math.round(((below + (same - 1) / 2) / (players - 1)) * 100);
  }
  return { players, average: Math.min(avg, MAX_SCORE), beat };
}

// ---------- email ----------
async function sendMail(env: Env, to: string, subject: string, text: string) {
  if (!env.RESEND_API_KEY || !env.MAIL_FROM) return false;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM, to, subject, text }),
  });
  return r.ok;
}

async function body(req: Request): Promise<Record<string, any>> {
  try { return (await req.json()) as Record<string, any>; } catch { return {}; }
}

// ---------- router ----------
export async function handle(req: Request, env: Env, now = new Date()): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '');
  const site = (env.SITE_URL || url.origin).replace(/\/+$/, '');
  const today = utcDayKey(now);
  const launch = launchOf(env);
  try {
    if (path === '/api/config' && req.method === 'GET') {
      return json({
        launch,
        days: B.days.length,
        pro: Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_PRICE_MONTHLY && env.TOKEN_SECRET),
        prices: { monthly: env.PRICE_LABEL_MONTHLY || '$2.99', yearly: env.PRICE_LABEL_YEARLY || '$19.99' },
        trialDays: Number(env.TRIAL_DAYS || 0),
        restoreByEmail: Boolean(env.RESEND_API_KEY && env.MAIL_FROM),
      });
    }

    if (path === '/api/round' && req.method === 'GET') {
      const date = url.searchParams.get('date');
      if (!isDayKey(date)) return err(400, 'Send date as YYYY-MM-DD');
      if (daysBetween(launch, date) < 0) return err(404, 'There was no round on that day');
      // Local dates run from UTC-12 to UTC+14, so "today" for someone is within a day of UTC today.
      if (daysBetween(today, date) > 1) return err(403, 'That round is not out yet');
      const isRecent = daysBetween(date, today) <= 1 + FREE_PAST_DAYS;
      if (!isRecent && !(await readToken(env, bearer(req), 'pro'))) return err(402, 'Past rounds are part of Pro');
      return json(roundFor(env, date));
    }

    if (path === '/api/practice' && req.method === 'GET') {
      if (!(await readToken(env, bearer(req), 'pro'))) return err(402, 'Practice is part of Pro');
      const all = Object.values(B.questions);
      const picked: Question[] = [];
      const seen = new Set<string>();
      while (picked.length < 5 && seen.size < all.length) {
        const q = all[Math.floor(Math.random() * all.length)];
        if (seen.has(q.id)) continue;
        seen.add(q.id);
        if (picked.some((p) => p.country === q.country)) continue;
        picked.push(q);
      }
      picked.sort((a, b) => a.difficulty - b.difficulty);
      return json({ number: 0, date: 'practice', questions: picked } satisfies Round);
    }

    if (path === '/api/score' && req.method === 'POST') {
      const b = await body(req);
      if (!isDayKey(b.date) || typeof b.score !== 'number' || b.score < 0 || b.score > MAX_SCORE) return err(400, 'Bad score');
      if (Math.abs(daysBetween(today, b.date)) > 2) return json({ stats: await statsFor(env, b.date, b.score) });
      return json({ stats: await recordScore(env, b.date, Math.round(b.score)) });
    }

    // ----- Pro -----
    if (path === '/api/pro/checkout' && req.method === 'POST') {
      const b = await body(req);
      const price = b.plan === 'yearly' ? env.STRIPE_PRICE_YEARLY : env.STRIPE_PRICE_MONTHLY;
      if (!price || !env.TOKEN_SECRET) return err(503, 'Pro is not open yet');
      const trial = Number(env.TRIAL_DAYS || 0);
      const session = await stripe(env, 'POST', 'checkout/sessions', {
        mode: 'subscription',
        line_items: { 0: { price, quantity: 1 } },
        success_url: `${site}/?pro=welcome&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${site}/?pro=cancelled`,
        allow_promotion_codes: true,
        billing_address_collection: 'auto',
        subscription_data: trial > 0 ? { trial_period_days: trial } : undefined,
      });
      return json({ url: session.url });
    }

    if (path === '/api/pro/claim' && req.method === 'POST') {
      const b = await body(req);
      if (typeof b.session_id !== 'string' || !b.session_id.startsWith('cs_')) return err(400, 'Missing checkout session');
      const s = await stripe(env, 'GET', `checkout/sessions/${encodeURIComponent(b.session_id)}`);
      if (s.status !== 'complete' || !s.customer) return err(402, 'Checkout is not complete');
      const sub = await activeSub(env, s.customer);
      if (!sub) return err(402, 'No active subscription');
      return json({ token: await proTokenFor(env, s.customer, sub), email: s.customer_details?.email || null });
    }

    if (path === '/api/pro/refresh' && req.method === 'POST') {
      const t = await readToken(env, bearer(req), 'pro', 60 * 86400);
      if (!t) return err(401, 'Sign in again');
      const sub = await activeSub(env, t.c);
      if (!sub) return err(402, 'Your Pro plan has ended');
      return json({ token: await proTokenFor(env, t.c, sub) });
    }

    if (path === '/api/pro/portal' && req.method === 'POST') {
      const t = await readToken(env, bearer(req), 'pro', 60 * 86400);
      if (!t) return err(401, 'Sign in again');
      const p = await stripe(env, 'POST', 'billing_portal/sessions', { customer: t.c, return_url: `${site}/` });
      return json({ url: p.url });
    }

    if (path === '/api/pro/restore' && req.method === 'POST') {
      const b = await body(req);
      const email = String(b.email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return err(400, 'Enter a valid email');
      if (!env.RESEND_API_KEY || !env.MAIL_FROM) return err(501, 'Email restore is not set up');
      const found = await stripe<{ data: any[] }>(env, 'GET', 'customers/search', { query: `email:'${email.replace(/'/g, "\\'")}'`, limit: 5 });
      for (const c of found.data) {
        if (await activeSub(env, c.id)) {
          const rt = await signToken(env, { k: 'restore', c: c.id, exp: Math.floor(Date.now() / 1000) + 1800 });
          await sendMail(env, email, 'Your Silly Point Pro link', `Tap this link on the device where you want Pro:\n\n${site}/?restore=${rt}\n\nIt works for 30 minutes. If you didn't ask for it, you can ignore this email.`);
          break;
        }
      }
      return json({ ok: true }); // same answer either way, so emails can't be probed
    }

    if (path === '/api/pro/redeem' && req.method === 'POST') {
      const b = await body(req);
      const t = await readToken(env, b.restore, 'restore');
      if (!t) return err(401, 'That link has expired');
      const sub = await activeSub(env, t.c);
      if (!sub) return err(402, 'No active subscription');
      return json({ token: await proTokenFor(env, t.c, sub) });
    }

    return err(404, 'Not found');
  } catch (e) {
    console.error(e);
    return err(500, 'Something went wrong on our side');
  }
}
