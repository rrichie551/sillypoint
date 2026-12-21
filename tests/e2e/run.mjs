// End-to-end check on many screen sizes: plays a full round, opens every sheet, and checks layout.
// Usage: BASE=http://localhost:4173 BROWSER=chromium|firefox|webkit node tests/e2e/run.mjs
// E2E_CHROMIUM / E2E_CHROMIUM_ARGS point at a custom Chromium (used where Playwright's download is blocked).
import { chromium, firefox, webkit } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE || 'http://localhost:4173';
const NAME = process.env.BROWSER || 'chromium';
const SHOTS = process.env.SHOTS || '';
const engines = { chromium, firefox, webkit };
const sizes = [
  ['iphone-se', 320, 568, true], ['android-small', 360, 640, true], ['iphone-8', 375, 667, true], ['iphone-15', 390, 844, true],
  ['pixel-xl', 414, 896, true], ['iphone-pro-max', 430, 932, true], ['phone-landscape', 844, 390, true], ['ipad-mini', 768, 1024, true],
  ['ipad-air', 820, 1180, true], ['ipad-landscape', 1024, 768, true], ['laptop', 1280, 800, false], ['desktop', 1440, 900, false], ['full-hd', 1920, 1080, false],
];
const only = process.env.SIZES ? process.env.SIZES.split(',') : null;
const launchOpts = NAME === 'chromium' && process.env.E2E_CHROMIUM
  ? { executablePath: process.env.E2E_CHROMIUM, args: (process.env.E2E_CHROMIUM_ARGS || '').split(' ').filter(Boolean) }
  : NAME === 'chromium' ? { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }
  : NAME === 'firefox' ? { firefoxUserPrefs: { 'webgl.force-enabled': true, 'webgl.disabled': false, 'webgl.enable-webgl2': true } } : {};
const browser = await engines[NAME].launch(launchOpts);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

let failures = 0;
let noWebgl = 0;
const fail = (size, msg) => { failures++; console.log(`  ✗ [${size}] ${msg}`); };

async function layoutChecks(page, size, where) {
  const r = await page.evaluate(() => {
    const out = [];
    const W = innerWidth, H = innerHeight;
    if (document.documentElement.scrollWidth > W + 1) out.push(`page scrolls sideways (${document.documentElement.scrollWidth}px > ${W}px)`);
    for (const el of document.querySelectorAll('button, a.btn, input')) {
      const b = el.getBoundingClientRect();
      const st = getComputedStyle(el);
      if (!b.width || st.visibility === 'hidden' || el.closest('[hidden]')) continue;
      if (el.closest('.results') || el.closest('.sheet')) continue; // scroll containers checked below
      if (b.right > W + 1 || b.left < -1 || b.bottom > H + 1 || b.top < -1) out.push(`"${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)}" is off screen`);
    }
    for (const el of document.querySelectorAll('button, a.btn')) {
      const b = el.getBoundingClientRect();
      if (b.width && (b.height < 36 || b.width < 36)) out.push(`tap target too small: "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)}" ${Math.round(b.width)}x${Math.round(b.height)}`);
    }
    for (const el of document.querySelectorAll('.home, .clue, .reveal, .sheet')) {
      const b = el.getBoundingClientRect();
      if (b.width > W + 1) out.push(`${el.className} wider than screen`);
    }
    return out;
  });
  r.forEach((m) => fail(size, `${where}: ${m}`));
}

for (const [size, w, h, touch] of sizes) {
  if (only && !only.includes(size)) continue;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch && NAME === 'chromium' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/adsbygoogle|favicon/.test(m.text())) errors.push(m.text()); });
  const shot = async (n) => SHOTS && page.screenshot({ path: `${SHOTS}/${NAME}-${size}-${n}.png` });
  try {
    // First visit shows How to play once.
    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForSelector('.home');
    await page.waitForSelector('.scrim .sheet', { timeout: 4000 });
    await layoutChecks(page, size, 'how-to-play');
    await shot('0-howto');
    await page.click('.sheet .btn-primary');
    await page.waitForSelector('.scrim', { state: 'detached' });
    await page.waitForTimeout(800);
    await layoutChecks(page, size, 'home');
    await shot('1-home');
    const hasMap = await page.evaluate(() => Boolean(window.__sp?.gm?.map));
    if (!hasMap) {
      // This browser build has no WebGL (headless Firefox on CI runners). Check the screens that don't need the map.
      noWebgl++;
      for (const act of ['stats', 'archive', 'howto']) {
        await page.click(`.topbar [data-act="${act}"]`);
        await page.waitForSelector('.scrim .sheet');
        await layoutChecks(page, size, act);
        await page.keyboard.press('Escape');
        await page.waitForSelector('.scrim', { state: 'detached' });
      }
      if (errors.filter((e) => !/WebGL/i.test(e)).length) fail(size, `errors on page: ${errors.join(' | ')}`);
      console.log(`  - ${NAME} ${size}: no WebGL here, checked home and sheets only`);
      await ctx.close();
      continue;
    }

    // Play a full round.
    await page.click('[data-play]');
    for (let i = 0; i < 5; i++) {
      await page.waitForSelector('.clue p');
      await page.waitForTimeout(500);
      if (i === 0) { await layoutChecks(page, size, 'clue'); await shot('2-clue'); }
      // Tap the middle of the free map area (between the clue card and the bottom).
      const clueBottom = await page.$eval('.clue', (e) => e.getBoundingClientRect().bottom);
      const y = Math.round(clueBottom + (h - clueBottom) * 0.45);
      if (touch && NAME !== 'firefox') await page.touchscreen.tap(Math.round(w / 2 + (i - 2) * 12), y);
      else await page.mouse.click(Math.round(w / 2 + (i - 2) * 12), y);
      await page.waitForSelector('.reveal [data-next]', { timeout: 5000 });
      await page.waitForTimeout(1400);
      if (i === 0) {
        await layoutChecks(page, size, 'reveal');
        await shot('3-reveal');
        const overlap = await page.evaluate(() => {
          const c = document.querySelector('.clue').getBoundingClientRect();
          const r = document.querySelector('.reveal').getBoundingClientRect();
          const xOverlap = Math.min(c.right, r.right) - Math.max(c.left, r.left);
          return xOverlap > 2 && r.top < c.bottom - 2 ? Math.round(c.bottom - r.top) : 0;
        });
        if (overlap) fail(size, `reveal card covers the clue by ${overlap}px`);
      }
      await page.click('.reveal [data-next]');
    }
    await page.waitForSelector('.results .score-hero');
    await page.waitForTimeout(700);
    await layoutChecks(page, size, 'results');
    await shot('4-results');
    const total = await page.$eval('.score-hero .big', (e) => e.textContent);
    if (!/^\d[\d,]*$/.test(total)) fail(size, `bad total "${total}"`);
    const saved = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('sillypoint:v1')).plays)[0]);
    if (!saved?.done || saved.picks.length !== 5) fail(size, 'round was not saved as finished');

    // Share copies the text (desktop path).
    if (NAME === 'chromium' && !touch) {
      await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
      await page.click('[data-share]');
      await page.waitForSelector('.toast');
      const clip = await page.evaluate(() => navigator.clipboard.readText());
      if (!/^Silly Point No\. \d+ · [\d,]+\/1,000\n[🟢🟡🟠🔴]{5}\n/u.test(clip)) fail(size, `share text looks wrong: ${JSON.stringify(clip)}`);
    }

    // Stats and archive sheets; a locked round opens Pro.
    for (const act of ['stats', 'archive']) {
      await page.click(`.topbar [data-act="${act}"]`);
      await page.waitForSelector('.scrim .sheet');
      await page.waitForTimeout(300);
      await layoutChecks(page, size, act);
      await shot(`5-${act}`);
      if (act === 'archive') {
        const locked = page.locator('[data-day][data-free="false"]').first();
        if (await locked.count()) {
          await locked.click();
          await page.waitForSelector('.plan, .sheet h2');
          await page.waitForTimeout(300);
          await layoutChecks(page, size, 'pro');
          await shot('6-pro');
        }
      }
      await page.keyboard.press('Escape');
      await page.waitForSelector('.scrim', { state: 'detached' });
    }

    // Reload: home shows the finished score; the How to play sheet does not come back.
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.home .done-summary');
    await page.waitForTimeout(1200);
    if (await page.$('.scrim')) fail(size, 'How to play opened again on a second visit');

    // A Pro player can open an old round.
    const token = process.env.PRO_TOKEN;
    if (token) {
      await page.evaluate((t) => { const s = JSON.parse(localStorage.getItem('sillypoint:v1')); s.pro = { token: t, checkedAt: Date.now() }; localStorage.setItem('sillypoint:v1', JSON.stringify(s)); }, token);
      await page.reload({ waitUntil: 'load' });
      await page.waitForSelector('.home');
      await page.click('.topbar [data-act="archive"]');
      await page.locator('[data-day][data-free="false"]').first().click();
      await page.waitForSelector('.clue p', { timeout: 5000 });
    }
    if (errors.length) fail(size, `errors on page: ${errors.slice(0, 3).join(' | ')}`);
    console.log(`  ${failures ? '·' : '✓'} ${NAME} ${size} ${w}x${h}`);
  } catch (e) {
    fail(size, `crashed: ${e.message.split('\n').slice(0, 3).join(' ')}${errors.length ? ` | page errors: ${errors.slice(0, 3).join(' | ')}` : ''}`);
    await shot('crash');
  }
  await ctx.close();
}
await browser.close();
console.log(failures ? `\n${failures} problem(s) found` : noWebgl ? `\nNo problems; ${noWebgl} size(s) had no WebGL, so the round itself was not played there` : '\nAll sizes passed');
process.exit(failures ? 1 : 0);
