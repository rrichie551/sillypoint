import { describe, it, expect, vi, beforeEach } from 'vitest';
import { handle, signToken, readToken, type Env } from '../../functions/_lib/app';
import bank from '../../functions/_lib/bank.json';

const NOW = new Date('2027-01-10T12:00:00Z');
const base: Env = { LAUNCH_DATE: '2027-01-01', TOKEN_SECRET: 'test-secret', SITE_URL: 'https://sp.test' };
const get = (path: string, env: Env = base, headers: Record<string, string> = {}) => handle(new Request(`https://sp.test${path}`, { headers }), env, NOW);
const post = (path: string, body: unknown, env: Env = base, headers: Record<string, string> = {}) =>
  handle(new Request(`https://sp.test${path}`, { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', ...headers } }), env, NOW);

function memoryDb() {
  const rows = new Map<string, number>();
  return {
    prepare: () => ({
      bind: (...v: any[]) => ({
        run: async () => { const k = `${v[0]}|${v[1]}`; rows.set(k, (rows.get(k) || 0) + 1); return {}; },
        all: async () => ({ results: [...rows].filter(([k]) => k.startsWith(`${v[0]}|`)).map(([k, n]) => ({ bucket: Number(k.split('|')[1]), n })) as any[] }),
      }),
    }),
  };
}

describe('question bank', () => {
  it('has 5 distinct-country questions every day and every id resolves', () => {
    const b = bank as any;
    expect(b.days.length).toBeGreaterThanOrEqual(30);
    for (const day of b.days) {
      expect(day).toHaveLength(5);
      const qs = day.map((id: string) => b.questions[id]);
      qs.forEach((q: any) => expect(q).toBeTruthy());
      expect(new Set(qs.map((q: any) => q.country)).size).toBe(5);
    }
  });
  it('never repeats a question across the schedule', () => {
    const all = (bank as any).days.flat();
    expect(new Set(all).size).toBe(all.length);
  });
});

describe('rounds', () => {
  it('serves today and numbers it from launch', async () => {
    const r = await get('/api/round?date=2027-01-10');
    expect(r.status).toBe(200);
    const j: any = await r.json();
    expect(j.number).toBe(10);
    expect(j.questions).toHaveLength(5);
  });
  it('lets anyone play yesterday and a timezone-ahead today', async () => {
    expect((await get('/api/round?date=2027-01-09')).status).toBe(200);
    expect((await get('/api/round?date=2027-01-11')).status).toBe(200);
  });
  it('keeps future rounds hidden', async () => expect((await get('/api/round?date=2027-01-12')).status).toBe(403));
  it('asks for Pro on older rounds', async () => expect((await get('/api/round?date=2027-01-03')).status).toBe(402));
  it('opens older rounds for Pro', async () => {
    const token = await signToken(base, { k: 'pro', c: 'cus_1', exp: NOW.getTime() / 1000 + 86400 });
    expect((await get('/api/round?date=2027-01-03', base, { authorization: `Bearer ${token}` })).status).toBe(200);
  });
  it('refuses days before launch and bad dates', async () => {
    expect((await get('/api/round?date=2026-12-25')).status).toBe(404);
    expect((await get('/api/round?date=tomorrow')).status).toBe(400);
  });
  it('gates practice behind Pro', async () => {
    expect((await get('/api/practice')).status).toBe(402);
    const token = await signToken(base, { k: 'pro', c: 'cus_1', exp: NOW.getTime() / 1000 + 86400 });
    const r = await get('/api/practice', base, { authorization: `Bearer ${token}` });
    const j: any = await r.json();
    expect(j.questions).toHaveLength(5);
    expect(new Set(j.questions.map((q: any) => q.country)).size).toBe(5);
  });
});

describe('tokens', () => {
  it('rejects tampered, expired and wrong-kind tokens', async () => {
    const t = await signToken(base, { k: 'pro', c: 'cus_1', exp: Date.now() / 1000 + 100 });
    expect(await readToken(base, t, 'pro')).toBeTruthy();
    expect(await readToken(base, t.slice(0, -2) + 'xx', 'pro')).toBeNull();
    expect(await readToken({ ...base, TOKEN_SECRET: 'other' }, t, 'pro')).toBeNull();
    expect(await readToken(base, t, 'restore')).toBeNull();
    const old = await signToken(base, { k: 'pro', c: 'cus_1', exp: Date.now() / 1000 - 100 });
    expect(await readToken(base, old, 'pro')).toBeNull();
    expect(await readToken(base, old, 'pro', 1000)).toBeTruthy();
  });
});

describe('scores', () => {
  it('records scores and reports how many you beat', async () => {
    const env = { ...base, DB: memoryDb() };
    for (const s of [100, 300, 500, 700]) await post('/api/score', { date: '2027-01-10', score: s }, env);
    const r: any = await (await post('/api/score', { date: '2027-01-10', score: 900 }, env)).json();
    expect(r.stats.players).toBe(5);
    expect(r.stats.beat).toBe(100);
  });
  it('rejects impossible scores', async () => expect((await post('/api/score', { date: '2027-01-10', score: 5000 })).status).toBe(400));
  it('still answers without a database', async () => {
    const r: any = await (await post('/api/score', { date: '2027-01-10', score: 500 })).json();
    expect(r.stats).toBeNull();
  });
});

describe('pro with stripe', () => {
  const env: Env = { ...base, STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_PRICE_MONTHLY: 'price_m', STRIPE_PRICE_YEARLY: 'price_y', TRIAL_DAYS: '7' };
  let calls: { url: string; init: RequestInit }[] = [];
  beforeEach(() => {
    calls = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      const u = new URL(url);
      const ok = (d: unknown) => new Response(JSON.stringify(d), { status: 200 });
      if (u.pathname === '/v1/checkout/sessions' && init.method === 'POST') return ok({ url: 'https://checkout.stripe.com/c/pay/cs_test_1' });
      if (u.pathname.startsWith('/v1/checkout/sessions/')) return ok({ status: 'complete', customer: 'cus_9', customer_details: { email: 'a@b.co' } });
      if (u.pathname === '/v1/subscriptions') return ok({ data: [{ status: u.searchParams.get('customer') === 'cus_gone' ? 'canceled' : 'trialing', current_period_end: NOW.getTime() / 1000 + 7 * 86400 }] });
      if (u.pathname === '/v1/billing_portal/sessions') return ok({ url: 'https://billing.stripe.com/p/session/x' });
      return new Response(JSON.stringify({ error: { message: 'nope' } }), { status: 400 });
    }));
  });

  it('reports pro as open in config', async () => {
    const c: any = await (await get('/api/config', env)).json();
    expect(c.pro).toBe(true);
    expect(c.trialDays).toBe(7);
  });
  it('creates a subscription checkout with the yearly price and the trial', async () => {
    const r: any = await (await post('/api/pro/checkout', { plan: 'yearly' }, env)).json();
    expect(r.url).toContain('checkout.stripe.com');
    const body = String(calls[0].init.body);
    expect(body).toContain('mode=subscription');
    expect(decodeURIComponent(body)).toContain('line_items[0][price]=price_y');
    expect(decodeURIComponent(body)).toContain('subscription_data[trial_period_days]=7');
    expect(decodeURIComponent(body)).toContain('success_url=https://sp.test/?pro=welcome&session_id={CHECKOUT_SESSION_ID}');
  });
  it('turns a finished checkout into a Pro token that opens the archive', async () => {
    const r: any = await (await post('/api/pro/claim', { session_id: 'cs_test_1' }, env)).json();
    expect(r.email).toBe('a@b.co');
    expect((await get('/api/round?date=2027-01-02', env, { authorization: `Bearer ${r.token}` })).status).toBe(200);
  });
  it('refreshes while the plan is live and stops after it ends', async () => {
    const live = await signToken(env, { k: 'pro', c: 'cus_9', exp: NOW.getTime() / 1000 - 10 });
    expect((await post('/api/pro/refresh', {}, env, { authorization: `Bearer ${live}` })).status).toBe(200);
    const gone = await signToken(env, { k: 'pro', c: 'cus_gone', exp: NOW.getTime() / 1000 - 10 });
    expect((await post('/api/pro/refresh', {}, env, { authorization: `Bearer ${gone}` })).status).toBe(402);
  });
  it('opens the billing portal for Pro players only', async () => {
    expect((await post('/api/pro/portal', {}, env)).status).toBe(401);
    const t = await signToken(env, { k: 'pro', c: 'cus_9', exp: NOW.getTime() / 1000 + 10 });
    const r: any = await (await post('/api/pro/portal', {}, env, { authorization: `Bearer ${t}` })).json();
    expect(r.url).toContain('billing.stripe.com');
  });
  it('says Pro is closed when Stripe is not set up', async () => expect((await post('/api/pro/checkout', { plan: 'monthly' })).status).toBe(503));
});
