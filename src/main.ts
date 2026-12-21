import './styles.css';
import type { Round, Question } from '../shared/types';
import { distanceKm, pointsFor, tierFor, TIERS, MAX_SCORE, MAX_PER_QUESTION } from '../shared/score';
import { addDays, daysBetween, roundNumber } from '../shared/days';
import { api, ApiError, type Config } from './lib/api';
import { store, stats, today, type Play } from './lib/store';
import { createMap, type GameMap } from './lib/map';
import { shareText, verdict } from './lib/share';
import { icons } from './lib/icons';
import { mountAd } from './lib/ads';

const SITE = ((import.meta.env.VITE_SITE_URL as string) || location.origin).replace(/\/$/, '');
const app = document.getElementById('app')!;
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const fmt = (n: number) => n.toLocaleString('en-US');
const fmtKm = (km: number) => (km < 1 ? 'Right on it' : km < 10 ? `${km.toFixed(1)} km away` : `${fmt(Math.round(km))} km away`);
const longDate = (key: string) => new Date(key + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const shortDate = (key: string) => new Date(key + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

let config: Config = { launch: '2026-12-21', days: 32, pro: false, prices: { monthly: '$2.99', yearly: '$19.99' }, trialDays: 0, restoreByEmail: false };
let gm: GameMap;
const isPro = () => Boolean(store.get().pro?.token);

// ---------------------------------------------------------------- chrome
function topbar(opts: { home?: boolean } = {}) {
  const pro = isPro();
  return `<header class="topbar">
    <button class="wordmark" data-act="home" aria-label="Silly Point home">Silly Point<span class="ball" aria-hidden="true"></span></button>
    <nav class="icon-row" aria-label="Menu">
      ${opts.home ? `<button class="pro-pill ${pro ? 'is-pro' : ''}" data-act="pro">${pro ? 'Pro' : 'Go Pro'}</button>` : ''}
      <button class="icon-btn" data-act="archive" aria-label="Past rounds">${icons.calendar}</button>
      <button class="icon-btn" data-act="stats" aria-label="Your stats">${icons.stats}</button>
      <button class="icon-btn" data-act="howto" aria-label="How to play">${icons.help}</button>
    </nav>
  </header>`;
}
function bindChrome(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>('[data-act]').forEach((b) => b.addEventListener('click', () => {
    const a = b.dataset.act;
    if (a === 'home') goHome();
    if (a === 'archive') openArchive();
    if (a === 'stats') openStats();
    if (a === 'howto') openHowTo();
    if (a === 'pro') isPro() ? openManage() : openPro('menu');
  }));
}

function toast(msg: string) {
  document.querySelector('.toast')?.remove();
  const t = Object.assign(document.createElement('div'), { className: 'toast', role: 'status', textContent: msg });
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}

// ---------------------------------------------------------------- sheets
function sheet(html: string, opts: { label: string; onClose?: () => void } = { label: 'Dialog' }) {
  closeSheet();
  const scrim = document.createElement('div');
  scrim.className = 'scrim';
  scrim.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(opts.label)}"><div class="grab"></div>${html}</div>`;
  const close = () => { scrim.remove(); document.removeEventListener('keydown', onKey); opts.onClose?.(); };
  const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
  scrim.addEventListener('click', (e) => { if (e.target === scrim) close(); });
  scrim.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
  document.addEventListener('keydown', onKey);
  document.body.appendChild(scrim);
  const box = scrim.querySelector('.sheet') as HTMLElement;
  box.tabIndex = -1;
  box.focus({ preventScroll: true });
  (scrim as any).close = close;
  return scrim;
}
function closeSheet() { const s = document.querySelector('.scrim') as any; s?.close?.(); }
const sheetTop = (title: string) => `<div class="top"><h2>${title}</h2><button class="icon-btn" data-close aria-label="Close">${icons.close}</button></div>`;

function openHowTo(onDone?: () => void) {
  const s = sheet(`${sheetTop('How to play')}
    <ol class="steps">
      <li><span class="n">1</span><div><b>Read the clue</b><span>Five famous cricket moments, a new set every day at midnight.</span></div></li>
      <li><span class="n">2</span><div><b>Tap the map where it happened</b><span>Spin and zoom the globe, then tap the ground you think it was. Your tap is your answer.</span></div></li>
      <li><span class="n">3</span><div><b>Score up to ${MAX_PER_QUESTION} a moment</b><span>Within 30 km is full marks. The further away, the fewer points, up to ${fmt(MAX_SCORE)} a day.</span></div></li>
    </ol>
    <div class="legend">${(Object.keys(TIERS) as (keyof typeof TIERS)[]).map((k) => `<div><span class="tier ${k}">${TIERS[k].label}</span></div>`).join('')}</div>
    <button class="btn btn-primary btn-block" data-close>Got it</button>`, { label: 'How to play', onClose: () => { store.setSeenHowTo(); onDone?.(); } });
  return s;
}

function openStats() {
  const s = stats();
  const max = Math.max(1, ...s.buckets);
  const labels = ['0–199', '200–399', '400–599', '600–799', '800+'];
  sheet(`${sheetTop('Your stats')}
    <div class="stat-grid">
      <div><b class="num">${s.played}</b><span>Played</span></div>
      <div><b class="num">${s.average}</b><span>Average</span></div>
      <div><b class="num">${s.streak}</b><span>Streak</span></div>
      <div><b class="num">${s.best}</b><span>Best</span></div>
    </div>
    <div class="eyebrow" style="margin-bottom:10px">Daily scores</div>
    <div class="bars">${s.buckets.map((n, i) => `<div class="bar"><span>${labels[i]}</span><div class="track"><div class="fill" style="width:${(n / max) * 100}%"></div></div><span class="num">${n}</span></div>`).reverse().join('')}</div>
    <p class="fine">Longest streak: ${s.maxStreak} ${s.maxStreak === 1 ? 'day' : 'days'}. Stats stay on this device.</p>`, { label: 'Your stats' });
}

function openArchive() {
  const t = today();
  const total = Math.max(1, roundNumber(config.launch, t));
  const rows: string[] = [];
  for (let i = 0; i < Math.min(total, 120); i++) {
    const key = addDays(t, -i);
    if (daysBetween(config.launch, key) < 0) break;
    const n = roundNumber(config.launch, key);
    const p = store.play(key);
    const free = i <= 1;
    const right = p?.done ? `<span class="num">${fmt(p.total)}</span>` : free || isPro() ? `Play ${icons.arrow}` : `${icons.lock}`;
    rows.push(`<li><button data-day="${key}" data-free="${free}"><span><span class="t">No. ${n}</span> <span class="s">· ${i === 0 ? 'Today' : i === 1 ? 'Yesterday' : shortDate(key)}</span></span><span class="r">${right}</span></button></li>`);
  }
  const s = sheet(`${sheetTop('Past rounds')}
    <p style="margin:6px 0 0">${isPro() ? 'Every round since launch, ready when you are.' : 'Today and yesterday are free. Pro opens every round since launch.'}</p>
    <div class="practice-card"><div><b>Practice</b><div class="s muted" style="font-size:13px">Five random moments, any time</div></div><button class="btn btn-quiet" data-practice style="min-height:42px;padding:0 16px">${isPro() ? 'Start' : `${icons.lock} Pro`}</button></div>
    <ul class="archive">${rows.join('')}</ul>`, { label: 'Past rounds' });
  s.querySelectorAll<HTMLButtonElement>('[data-day]').forEach((b) => b.addEventListener('click', () => {
    const key = b.dataset.day!;
    if (b.dataset.free !== 'true' && !isPro()) return openPro('archive');
    closeSheet();
    startDay(key);
  }));
  s.querySelector('[data-practice]')!.addEventListener('click', () => (isPro() ? (closeSheet(), startPractice()) : openPro('practice')));
}

type ProReason = 'menu' | 'archive' | 'practice' | 'results';
function openPro(reason: ProReason) {
  if (!config.pro) {
    sheet(`${sheetTop('Pro is coming')}<p>Every past round, unlimited practice and no ads. It opens soon. Today's round is always free.</p><button class="btn btn-primary btn-block" data-close>Back to the game</button>`, { label: 'Pro' });
    return;
  }
  const lead = { menu: 'More cricket, fewer distractions.', archive: 'That round is in the archive.', practice: 'Practice is part of Pro.', results: 'Fancy another innings?' }[reason];
  let plan: 'yearly' | 'monthly' = 'yearly';
  const trial = config.trialDays > 0;
  const s = sheet(`${sheetTop('Silly Point Pro')}
    <p style="margin:6px 0 0">${lead}</p>
    <ul class="perks">
      <li>${icons.check}<span>Every past round since launch</span></li>
      <li>${icons.check}<span>Unlimited practice rounds</span></li>
      <li>${icons.check}<span>No ads, anywhere</span></li>
      <li>${icons.check}<span>Keeps the game going for everyone</span></li>
    </ul>
    <div class="plans" role="radiogroup" aria-label="Plan">
      <button class="plan" role="radio" aria-checked="true" data-plan="yearly"><span class="radio"></span><span><b>Yearly<span class="save">Best value</span></b><span>${trial ? `${config.trialDays} days free, then ` : ''}${esc(config.prices.yearly)} a year</span></span><span class="price">${esc(config.prices.yearly)}</span></button>
      <button class="plan" role="radio" aria-checked="false" data-plan="monthly"><span class="radio"></span><span><b>Monthly</b><span>${trial ? `${config.trialDays} days free, then ` : ''}${esc(config.prices.monthly)} a month</span></span><span class="price">${esc(config.prices.monthly)}</span></button>
    </div>
    <button class="btn btn-primary btn-block" data-go>${trial ? `Start ${config.trialDays}-day free trial` : 'Continue'}</button>
    <p class="fine">${trial ? `You won't be charged until day ${config.trialDays + 1}. ` : ''}Cancel any time in two taps. Payments are handled by Stripe.</p>
    <div class="links"><button class="btn-text" data-restore style="font-size:13px;min-height:44px">Already Pro? Restore</button><button class="btn-text" data-close style="font-size:13px;min-height:44px">Not now</button></div>`, { label: 'Silly Point Pro' });
  const opts = s.querySelectorAll<HTMLButtonElement>('[data-plan]');
  opts.forEach((o) => o.addEventListener('click', () => { plan = o.dataset.plan as typeof plan; opts.forEach((x) => x.setAttribute('aria-checked', String(x === o))); }));
  const go = s.querySelector<HTMLButtonElement>('[data-go]')!;
  go.addEventListener('click', async () => {
    go.disabled = true; go.textContent = 'Opening checkout…';
    try { location.href = (await api.checkout(plan)).url; } catch (e) { go.disabled = false; go.textContent = 'Try again'; toast((e as Error).message); }
  });
  s.querySelector('[data-restore]')!.addEventListener('click', openRestore);
}

function openRestore() {
  const s = sheet(`${sheetTop('Restore Pro')}
    <p style="margin:6px 0 16px">${config.restoreByEmail ? 'Enter the email you paid with. We will send a link that turns Pro on for this device.' : 'Email us from the address you paid with and we will turn Pro on for this device.'}</p>
    ${config.restoreByEmail ? `<form data-form><label class="visually-hidden" for="rs-email">Email</label><input id="rs-email" class="field" type="email" required autocomplete="email" placeholder="you@example.com" /><div style="height:12px"></div><button class="btn btn-primary btn-block">Send my link</button></form>` : `<a class="btn btn-primary btn-block" href="/about#contact">Contact us</a>`}`, { label: 'Restore Pro' });
  s.querySelector('[data-form]')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = (s.querySelector('input') as HTMLInputElement).value;
    try { await api.restore(email); closeSheet(); toast('If that email has Pro, a link is on its way.'); } catch (err) { toast((err as Error).message); }
  });
}

function openManage() {
  const pro = store.get().pro;
  const s = sheet(`${sheetTop('You have Pro')}
    <p style="margin:6px 0 18px">Thanks for backing the game${pro?.email ? `, ${esc(pro.email)}` : ''}. Every round and practice are open, and ads are off.</p>
    <div class="share-row"><button class="btn btn-primary" data-practice>Start a practice round</button><button class="btn btn-quiet" data-portal>Manage or cancel plan</button></div>`, { label: 'Pro' });
  s.querySelector('[data-practice]')!.addEventListener('click', () => { closeSheet(); startPractice(); });
  s.querySelector('[data-portal]')!.addEventListener('click', async () => {
    try { location.href = (await api.portal()).url; } catch (e) { toast((e as Error).message); }
  });
}

// ---------------------------------------------------------------- home
function goHome() {
  closeSheet();
  gm.clear(); gm.onTap(null); gm.layout(true); gm.overview(); gm.spin(true);
  const key = today();
  const n = roundNumber(config.launch, key);
  const p = store.play(key);
  const before = n < 1;
  const inProgress = p && !p.done && p.picks.length > 0;
  app.innerHTML = `${topbar({ home: true })}
    <section class="home panel" aria-labelledby="home-title">
      <div class="eyebrow">${before ? 'Opening soon' : `No. ${n} · ${esc(longDate(key))}`}</div>
      ${p?.done ? `
        <h1 class="display" id="home-title">Today's round <em>is in.</em></h1>
        <div class="done-summary"><span class="big num">${fmt(p.total)}</span><span class="of">out of ${fmt(MAX_SCORE)}<br/>${esc(verdict(p.total))}</span></div>
        <div class="actions"><button class="btn btn-primary" data-results>See results ${icons.arrow}</button><button class="btn-text" data-yesterday>Play yesterday's</button></div>`
      : `
        <h1 class="display" id="home-title">Five cricket moments. <em>Tap where they happened.</em></h1>
        <p class="lead">A new round every day. No sign-up, about two minutes, and a score to send the group chat.</p>
        <div class="actions"><button class="btn btn-primary" data-play ${before ? 'disabled' : ''}>${inProgress ? `Carry on · ${p!.picks.length} of 5` : "Play today's round"}</button><span class="meta">${stats().streak > 0 ? `${stats().streak}-day streak` : 'Free, every day'}</span></div>`}
    </section>`;
  bindChrome(app);
  app.querySelector('[data-play]')?.addEventListener('click', () => startDay(key));
  app.querySelector('[data-results]')?.addEventListener('click', () => showResults(store.play(key)!));
  app.querySelector('[data-yesterday]')?.addEventListener('click', () => startDay(addDays(key, -1)));
}

// ---------------------------------------------------------------- play
async function startDay(key: string) {
  const existing = store.play(key);
  if (existing?.done) return showResults(existing);
  try {
    const round = await api.round(key);
    play(round, key);
  } catch (e) {
    if (e instanceof ApiError && e.status === 402) return openPro('archive');
    toast(e instanceof ApiError ? e.message : 'Check your connection and try again.');
  }
}
async function startPractice() {
  try { play(await api.practice(), `practice-${Date.now()}`); } catch (e) { if (e instanceof ApiError && e.status === 402) openPro('practice'); else toast((e as Error).message); }
}

function play(round: Round, key: string) {
  const prev = store.play(key);
  const state: Play = prev && !prev.done ? prev : { key, number: round.number, date: round.date, picks: [], total: 0, done: false, at: Date.now() };
  gm.spin(false); gm.clear(); gm.layout(false); gm.overview();
  const ask = () => {
    const i = state.picks.length;
    const q = round.questions[i];
    gm.clear();
    app.innerHTML = `${topbar()}
      <section class="clue panel" aria-live="polite">
        <div class="row"><div class="progress" aria-label="Moment ${i + 1} of 5">${round.questions.map((_, j) => `<i class="${j < i ? 'done' : j === i ? 'now' : ''}"></i>`).join('')}</div><span class="running num">${round.number > 0 ? `No. ${round.number} · ` : 'Practice · '}${fmt(state.total)} pts</span></div>
        <p>${esc(q.clue)}</p>
      </section>
      <div class="hint panel"><span class="dot"></span>Tap the map where it happened</div>
      <div class="zoom"><button class="panel" data-z="1" aria-label="Zoom in">${icons.plus}</button><button class="panel" data-z="-1" aria-label="Zoom out">${icons.minus}</button></div>`;
    bindChrome(app);
    app.querySelectorAll<HTMLElement>('[data-z]').forEach((b) => b.addEventListener('click', () => gm.zoomBy(Number(b.dataset.z))));
    gm.onTap((g) => answer(q, g));
  };
  const answer = (q: Question, g: { lat: number; lon: number }) => {
    gm.onTap(null);
    const km = distanceKm(g.lat, g.lon, q.lat, q.lon);
    const points = pointsFor(km);
    state.picks.push({ lat: +g.lat.toFixed(4), lon: +g.lon.toFixed(4), km: Math.round(km), points });
    state.total += points;
    const last = state.picks.length === round.questions.length;
    if (last) state.done = true;
    store.savePlay(state);
    const tier = tierFor(points);
    app.querySelector('.hint')?.remove();
    app.querySelector('.zoom')?.remove();
    const clueH = (app.querySelector('.clue') as HTMLElement).getBoundingClientRect().bottom;
    const sheetEl = document.createElement('section');
    sheetEl.className = 'reveal panel';
    sheetEl.setAttribute('aria-live', 'polite');
    sheetEl.innerHTML = `<div class="head"><div class="pts num">+${points}<small>/ ${MAX_PER_QUESTION}</small></div><span class="tier ${tier}">${TIERS[tier].label}</span></div>
      <div class="where">${esc(q.answer)}</div><div class="km num">${esc(fmtKm(km))} · ${q.year}</div>
      <p class="fact">${esc(q.fact)}</p>
      <button class="btn btn-primary btn-block" data-next>${last ? 'See your score' : 'Next moment'} ${icons.arrow}</button>`;
    app.appendChild(sheetEl);
    const next = sheetEl.querySelector<HTMLButtonElement>('[data-next]')!;
    next.addEventListener('click', () => (last ? finish() : ask()));
    const land = innerHeight < 520 && innerWidth > innerHeight;
    const gmReveal = () => gm.reveal(g, q, land ? { top: 60, bottom: 20, right: sheetEl.getBoundingClientRect().width + 30 } : { top: clueH + 30, bottom: sheetEl.getBoundingClientRect().height + 40 });
    try { gmReveal(); } catch (e) { console.warn(e); }
    next.focus({ preventScroll: true });
  };
  const finish = () => {
    if (round.number > 0) api.score(round.date, state.total).then((r) => { if (r.stats) { lastStats.set(state.key, r.stats); paintStats(state); } }).catch(() => {});
    showResults(state, round);
  };
  ask();
}

// ---------------------------------------------------------------- results
const lastStats = new Map<string, { players: number; average: number; beat: number | null }>();
let resultsRound: Round | null = null;

function showResults(p: Play, round?: Round) {
  resultsRound = round || resultsRound;
  closeSheet();
  gm.clear(); gm.onTap(null); gm.layout(false); gm.overview(); gm.spin(true);
  const s = stats();
  const isToday = p.date === today();
  const nudgeOk = !isPro() && config.pro && (store.get().nudgeHiddenUntil || 0) < Date.now();
  const names = resultsRound && resultsRound.date === p.date ? resultsRound.questions.map((q) => q.venue) : [];
  app.innerHTML = `${topbar()}
    <div class="results"><section class="card panel" aria-labelledby="res-title">
      <div class="eyebrow" id="res-title">${p.number > 0 ? `No. ${p.number} · ${esc(isToday ? 'Today' : shortDate(p.date))}` : 'Practice round'}</div>
      <div class="score-hero"><span class="big num">${fmt(p.total)}</span><span class="of">/ ${fmt(MAX_SCORE)}</span></div>
      <p class="verdict">${esc(verdict(p.total))}</p>
      <ul class="picks">${p.picks.map((x, i) => `<li><span class="d ${tierFor(x.points)}"></span><span class="v">${esc(names[i] || `Moment ${i + 1}`)}<span class="muted"> · ${esc(fmtKm(x.km).replace(' away', ''))}</span></span><span class="p">${x.points}</span></li>`).join('')}</ul>
      <div class="facts-row">
        <div><b class="num" data-beat>–</b><span>Beat today</span></div>
        <div><b class="num" data-avg>–</b><span>Average</span></div>
        <div><b class="num">${s.streak}</b><span>Day streak</span></div>
      </div>
      <div class="share-row">
        <button class="btn btn-primary" data-share>${icons.share} Share your score</button>
        ${isToday || p.number === 0 ? '' : `<button class="btn btn-quiet" data-today>Play today's round</button>`}
      </div>
      ${isToday ? `<p class="next">Next round in <span class="num" data-countdown></span></p>` : ''}
      ${nudgeOk ? `<div class="nudge"><button class="icon-btn x" data-hide aria-label="Hide for now">${icons.close}</button><h3>Want another innings?</h3><p>Pro opens every past round and unlimited practice, with no ads.${config.trialDays ? ` ${config.trialDays} days free.` : ''}</p><button class="btn btn-quiet" data-pro style="min-height:44px">See Pro</button></div>` : ''}
    </section>
    <div class="ad-slot" data-ad></div>
    <div class="links"><a href="/how-to-play">How it works</a><a href="/host">Host a round</a><a href="/about">About</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></div>
    </div>`;
  bindChrome(app);
  paintStats(p);
  app.querySelector('[data-share]')!.addEventListener('click', () => share(p));
  app.querySelector('[data-today]')?.addEventListener('click', () => startDay(today()));
  app.querySelector('[data-pro]')?.addEventListener('click', () => openPro('results'));
  app.querySelector('[data-hide]')?.addEventListener('click', (e) => { store.hideNudge(3); (e.currentTarget as HTMLElement).closest('.nudge')?.remove(); });
  if (!isPro()) mountAd(app.querySelector('[data-ad]') as HTMLElement);
  tick();
}
function paintStats(p: Play) {
  const st = lastStats.get(p.key);
  const beat = document.querySelector('[data-beat]');
  const avg = document.querySelector('[data-avg]');
  if (!st || !beat || !avg) return;
  beat.textContent = st.beat === null ? '–' : `${st.beat}%`;
  avg.textContent = st.players > 1 ? fmt(st.average) : '–';
}
let ticker = 0;
function tick() {
  clearInterval(ticker);
  const el = () => document.querySelector('[data-countdown]');
  const paint = () => {
    const e = el(); if (!e) return clearInterval(ticker);
    const now = new Date();
    const mid = new Date(now); mid.setHours(24, 0, 0, 0);
    const s = Math.max(0, Math.floor((+mid - +now) / 1000));
    e.textContent = [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((x) => String(x).padStart(2, '0')).join(':');
    if (s === 0) { clearInterval(ticker); goHome(); }
  };
  paint();
  ticker = window.setInterval(paint, 1000);
}

async function share(p: Play) {
  const text = shareText(p, SITE);
  const url = `${SITE}/?utm_source=share&utm_medium=social`;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ text: text.replace(/\n[^\n]*$/, ''), url }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(text); toast('Score copied. Paste it in your group chat.'); }
  catch {
    sheet(`${sheetTop('Copy your score')}<textarea class="field" style="height:120px;padding:14px" readonly>${esc(text)}</textarea>`, { label: 'Copy your score' });
  }
}

// ---------------------------------------------------------------- boot
function noMap(): GameMap {
  const nop = () => {};
  return { map: null as any, ready: Promise.resolve(), onTap: nop, spin: nop, overview: nop, layout: nop, reveal: nop, clear: nop, zoomBy: nop };
}

async function handleReturn() {
  const q = new URLSearchParams(location.search);
  const clean = () => history.replaceState(null, '', location.pathname);
  if (q.get('pro') === 'welcome' && q.get('session_id')) {
    clean();
    try { const r = await api.claim(q.get('session_id')!); store.setPro({ token: r.token, email: r.email, checkedAt: Date.now() }); toast('Welcome to Pro. Every round is open.'); }
    catch (e) { toast(`We couldn't confirm the payment yet: ${(e as Error).message}`); }
  } else if (q.get('pro') === 'cancelled') { clean(); }
  else if (q.get('restore')) {
    const t = q.get('restore')!; clean();
    try { const r = await api.redeem(t); store.setPro({ token: r.token, checkedAt: Date.now() }); toast('Pro is on for this device.'); }
    catch (e) { toast((e as Error).message); }
  }
  const pro = store.get().pro;
  if (pro && Date.now() - pro.checkedAt > 3 * 86_400_000) {
    api.refresh().then((r) => store.setPro({ ...pro, token: r.token, checkedAt: Date.now() })).catch((e) => { if (e instanceof ApiError && (e.status === 401 || e.status === 402)) store.setPro(undefined); });
  }
}

async function boot() {
  try {
    gm = createMap(document.getElementById('map')!);
  } catch (e) {
    // No WebGL (very old browser or hardware acceleration off): keep the app usable and say why.
    console.warn(e);
    gm = noMap();
    setTimeout(() => toast('Your browser could not draw the map. Turn on hardware acceleration or try another browser.'), 1200);
  }
  (window as any).__sp = { gm, store };
  try { config = await api.config(); } catch { /* offline: keep defaults */ }
  await handleReturn();
  goHome();
  if (!store.get().seenHowTo) setTimeout(() => { if (!document.querySelector('.scrim')) openHowTo(); }, 900);
}
boot();
