// Writes the info and SEO pages, sitemap, robots.txt and ads.txt into dist/ after `vite build`.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
const SITE = (process.env.VITE_SITE_URL || 'https://sillypoint.example').replace(/\/$/, '');
const EMAIL = process.env.SITE_EMAIL || 'hello@sillypoint.example';
const ADSENSE = process.env.VITE_ADSENSE_CLIENT || '';
const updated = '21 December 2026';

const shell = (path, title, desc, body, extraHead = '') => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><meta name="description" content="${desc}"><link rel="canonical" href="${SITE}${path}">
<meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:image" content="${SITE}/og.png"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/page.css"><meta name="theme-color" content="#F4EFE4">${extraHead}</head>
<body><header><a class="wordmark" href="/">Silly Point</a><a class="btn" href="/">Play today's round</a></header>
<main>${body}</main>
<footer><a href="/">Play</a><a href="/how-to-play">How to play</a><a href="/daily-cricket-trivia">Daily cricket trivia</a><a href="/cricket-grounds-quiz">Cricket grounds quiz</a><a href="/cricket-geography-game">Cricket geography game</a><a href="/host">Host a round</a><a href="/about">About</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></footer>
</body></html>`;
const faqLd = (qs) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })}</script>`;
const faqHtml = (qs) => qs.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join('');

const FAQ = {
  play: ['How do I play?', 'You get five famous cricket moments. For each one, tap the place on the globe where you think it happened. The closer you are, the more points you get: up to 200 a moment and 1,000 a day.'],
  dots: ['What do the coloured dots mean?', 'Green is Middled it (very close), yellow is Good length, orange is Edged and red is Wide (a long way off).'],
  when: ['When does the new round start?', 'At midnight, your local time.'],
  account: ['Do I need an account?', 'No. Open the site and play. Your scores are saved in your browser on that device.'],
  free: ['Is it free?', "Yes. Today's and yesterday's rounds are always free. Pro is optional and adds every past round, unlimited practice and no ads."],
  ads: ['Why are there ads?', 'Ads help keep the daily game free. They only appear on the results screen for free players, never while you play. Pro removes them.'],
  old: ['Can I play old rounds?', "Yesterday's round is free. Every round before that is part of Pro."],
  who: ['Who writes the moments?', 'Most rounds are written and fact-checked by us. Some days are set by guest hosts from the cricket world, and their name is shown on the round.'],
  wrong: ['I think an answer is wrong.', `Please tell us at ${EMAIL}. Every fact is checked, but if something slipped through we will fix it.`],
  name: ['Why "Silly Point"?', 'It is a fielding position right next to the batter. And in this game, you point on a map.'],
  cancel: ['How do I cancel Pro?', 'Open the Pro menu and tap "Manage or cancel plan". It opens Stripe\'s billing page, where you can cancel in a couple of taps. You keep Pro until the end of the period you paid for.'],
};

const pages = {
  '/how-to-play': ['How to play Silly Point · Daily cricket map game', 'Read a famous cricket moment, tap the globe where it happened, score up to 1,000 a day.', `
<h1>How to <em>play</em></h1><p class="lead">Five famous cricket moments a day. Read each clue, then tap the globe where you think it happened.</p>
<div class="card"><h3>1. Read the clue</h3><p>Every clue is a real moment: a record innings, a final, a famous spell. The clue never names the ground or the city.</p>
<h3>2. Tap the map</h3><p>Drag to spin the globe and pinch or scroll to zoom. Your tap is your answer, so take a moment before you tap.</p>
<h3>3. See how close you were</h3><p>The red ball shows where it really happened. Within 30 km scores the full 200. After that, points fall quickly for the first few hundred kilometres and slowly after that, so the right region still earns something.</p></div>
<h2>The four results</h2><p><b>Middled it</b> (green), <b>Good length</b> (yellow), <b>Edged</b> (orange) and <b>Wide</b> (red). Your share shows the five dots and your total, never the answers.</p>
<h2>Questions</h2>${faqHtml([FAQ.when, FAQ.account, FAQ.free, FAQ.old, FAQ.cancel])}`, faqLd([FAQ.when, FAQ.account, FAQ.free, FAQ.old, FAQ.cancel])],

  '/host': ['Host a round · Silly Point', 'Cricket writers and creators can set a day of Silly Point. Pick five moments, we check them, and the round carries your name.', `
<h1>Host a <em>round</em></h1><p class="lead">Pick five cricket moments you love. We check every fact, and on your day the round carries your name, for everyone who plays.</p>
<div class="card"><h3>What we need for each moment</h3><ul><li>A clue under 120 characters that does not name the ground or the city.</li><li>The ground, and the year.</li><li>One extra fact we can show after the tap.</li></ul>
<h3>Example</h3><p><b>Clue:</b> 2007, the first T20 World Cup: Yuvraj Singh hits Stuart Broad for six sixes in an over.<br><b>Ground:</b> Kingsmead, Durban. <b>Year:</b> 2007.<br><b>Extra fact:</b> Yuvraj reached fifty off 12 balls in the same innings.</p></div>
<p>Mix it up: one or two famous moments, a couple from your own corner of cricket, and one that will catch people out. Women's cricket and associate nations are very welcome.</p>
<p><a class="btn" href="mailto:${EMAIL}?subject=I%27d%20like%20to%20host%20a%20round">Email us your five</a></p>`],

  '/about': ['About Silly Point', 'Silly Point is a free daily cricket map game, made by a small independent team.', `
<h1>About</h1><p class="lead">Silly Point is a daily cricket game played on a globe. Five moments, one tap each, a score to post in the group chat.</p>
<p>It is made by a small independent team who love cricket and maps. The map uses country shapes from <a href="https://www.naturalearthdata.com/">Natural Earth</a>, which are in the public domain, drawn with <a href="https://maplibre.org/">MapLibre</a>.</p>
<h2 id="contact">Contact</h2><p>Spotted a wrong fact, want to host a round, or need help with Pro? Email <a href="mailto:${EMAIL}">${EMAIL}</a>.</p>
<h2>Questions</h2>${faqHtml([FAQ.who, FAQ.wrong, FAQ.name, FAQ.ads])}`, faqLd([FAQ.who, FAQ.wrong, FAQ.name, FAQ.ads])],

  '/privacy': ['Privacy · Silly Point', 'What Silly Point stores and why.', `
<h1>Privacy</h1><p class="lead">Short version: you can play without an account, and your scores stay in your browser.</p>
<h3>On your device</h3><p>Your rounds, scores, streak and settings are saved in your browser's local storage. Clearing your browser data removes them.</p>
<h3>Score counts</h3><p>When you finish a daily round, your total and the date are sent to our server so we can show how you compare with other players that day. This is stored as a count per score range, not linked to you.</p>
<h3>Pro payments</h3><p>Payments are handled by Stripe. We never see your card number. We keep a Stripe customer reference in a signed token in your browser so Pro stays on. If you ask us to restore Pro by email, we use your email only to send that link.</p>
<h3>Ads</h3><p>Free players may see ads from Google on the results screen. Google and its partners may use cookies to show and measure ads, subject to your consent where the law requires it. See <a href="https://policies.google.com/technologies/ads">how Google uses data from sites that use its services</a>.</p>
<h3>Analytics</h3><p>We may use privacy-friendly visit counts from our host, Cloudflare, which do not use cookies.</p>
<h3>Contact</h3><p>Questions or deletion requests: <a href="mailto:${EMAIL}">${EMAIL}</a>.</p><p><small>Last updated ${updated}.</small></p>`],

  '/terms': ['Terms · Silly Point', 'The terms for playing Silly Point and buying Pro.', `
<h1>Terms</h1><p class="lead">Silly Point is a free game. These terms cover playing it and the optional Pro plan.</p>
<h3>The game</h3><p>Play for fun. The questions are checked carefully, but we can make mistakes; tell us and we will fix them. Please don't try to break or overload the service.</p>
<h3>Pro</h3><p>Pro is a subscription billed by Stripe monthly or yearly at the price shown before you pay. If a free trial is offered, you won't be charged until it ends, and you can cancel before then. You can cancel any time from "Manage or cancel plan"; Pro stays on until the end of the period you paid for. Refunds follow the law where you live; email us if something went wrong.</p>
<h3>Content</h3><p>The game, its text and design belong to Silly Point. Team and tournament names are used only to describe real cricket events; we are not connected to the ICC, any board, league or team.</p>
<h3>Changes</h3><p>We may update these terms and will change the date below when we do.</p><p><small>Last updated ${updated}. Contact: <a href="mailto:${EMAIL}">${EMAIL}</a>.</small></p>`],

  '/cricket-grounds-quiz': ['Cricket grounds quiz: can you place the famous grounds?', 'Test how well you know the world\'s cricket grounds. A free daily quiz: five famous moments, you tap where they happened.', `
<h1>Cricket grounds <em>quiz</em></h1><p class="lead">Most fans know the moment. Fewer know exactly where it happened. Silly Point gives you five famous moments a day, and you place each one on the globe.</p><p><a class="btn" href="/">Play today's round</a></p>
<h2>Grounds you will meet</h2>
<div class="card"><h3>Lord's, London</h3><p>The home of cricket since 1814 and host of five men's World Cup finals.</p>
<h3>Melbourne Cricket Ground</h3><p>Venue of the first Test match in 1877 and one of the biggest stadiums in the world.</p>
<h3>Eden Gardens, Kolkata</h3><p>Famous for its huge, loud crowds and some of Test cricket's great comebacks.</p>
<h3>Kensington Oval, Barbados</h3><p>The Caribbean's grand old ground, and a World Cup final venue.</p>
<h3>The Wanderers, Johannesburg</h3><p>Set high on the Highveld, where the ball flies and big totals happen.</p>
<h3>Galle International Stadium</h3><p>A Test ground beside the Indian Ocean, overlooked by a centuries-old fort.</p></div>
<h2>Questions</h2>${faqHtml([FAQ.play, FAQ.dots, FAQ.free])}`, faqLd([FAQ.play, FAQ.dots, FAQ.free])],

  '/cricket-geography-game': ['Cricket geography game: famous moments on a map', 'A free cricket geography game. Five moments a day from Tests, ODIs and T20s around the world. Tap the globe, score up to 1,000.', `
<h1>A cricket <em>geography</em> game</h1><p class="lead">Cricket is played from Antigua to Auckland. Silly Point turns that into a daily game: read a moment, find it on the map.</p><p><a class="btn" href="/">Play today's round</a></p>
<h2>Why geography makes trivia better</h2><p>Knowing the answer is only half of it. Being 50 km out still scores well; being on the wrong continent does not. You get credit for knowing roughly where, and full marks for knowing exactly where.</p>
<h2>Moments from every cricket country</h2><p>Rounds mix eras and formats: Tests, ODIs, T20s and leagues, men's and women's cricket, the big nations and the associates. One day you might be in Barbados, Durban and Dharamsala before lunch.</p>
<h2>Play with friends</h2><p>Your share shows your score and five coloured dots, never the answers, so you can post it in the group chat without spoiling anyone's round.</p>
<h2>Questions</h2>${faqHtml([FAQ.play, FAQ.account, FAQ.when])}`, faqLd([FAQ.play, FAQ.account, FAQ.when])],

  '/daily-cricket-trivia': ['Daily cricket trivia: five moments, one globe', 'New cricket trivia every day at midnight. Five famous moments, tap where they happened. Free, no account, about two minutes.', `
<h1>Daily cricket <em>trivia</em></h1><p class="lead">A new round every day at midnight, your time. Five moments, about two minutes, and a score to post in the group.</p><p><a class="btn" href="/">Play today's round</a></p>
<h2>What's in a round</h2><p>Every day mixes eras and formats, famous moments and a couple that will catch you out. Each clue is fact-checked against match records.</p>
<h2>Guest hosts</h2><p>Some days are set by people from the cricket world, and the round carries their name. <a href="/host">Host a round</a>.</p>
<h2>Missed a day?</h2><p>Yesterday's round is free. Every older round, and unlimited practice, are part of Pro.</p>
<h2>Questions</h2>${faqHtml([FAQ.free, FAQ.old, FAQ.ads, FAQ.cancel])}`, faqLd([FAQ.free, FAQ.old, FAQ.ads, FAQ.cancel])],
};

for (const [path, [title, desc, body, head]] of Object.entries(pages)) {
  mkdirSync(`dist${path}`, { recursive: true });
  writeFileSync(`dist${path}/index.html`, shell(path, title, desc, body, head || ''));
}
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', ...Object.keys(pages)].map((p) => `  <url><loc>${SITE}${p === '/' ? '/' : p}</loc></url>`).join('\n')}\n</urlset>\n`);
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${SITE}/sitemap.xml\n`);
if (ADSENSE) writeFileSync('dist/ads.txt', `google.com, ${ADSENSE.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`);
// Main page: swap the site URL placeholder Vite leaves in meta tags.
const idx = readFileSync('dist/index.html', 'utf8').replaceAll('%VITE_SITE_URL%', SITE);
writeFileSync('dist/index.html', idx);
console.log(`build-pages: ${Object.keys(pages).length} pages for ${SITE}`);
