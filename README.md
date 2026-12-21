# Silly Point

The daily cricket map game. Five famous cricket moments a day: read the clue, tap the globe where it happened, score up to 1,000 and share the five coloured dots with your group chat.

Modelled on the daily "tap where it happened" sports games (GeoSports and friends), aimed at cricket fans in India, Pakistan, the UK, Australia, South Africa, New Zealand, the Caribbean and the diaspora.

## What's in it
- **Daily round** at local midnight, numbered from launch day, same five moments for everyone. No account.
- **Scoring:** 200 per moment, full marks within 30 km, a curve that is steep early and flat late. Tiers: Middled it, Good length, Edged, Wide.
- **Share:** text with the five dots (Web Share on phones, clipboard on desktop). No answers in the share.
- **Stats and streaks** on the device; **"you beat X% of players today"** from anonymous score counts (Cloudflare D1, optional).
- **Pro** (Stripe subscription, monthly or yearly, optional free trial): every past round, unlimited practice, no ads. Pro passes are signed tokens, refreshed against Stripe; Stripe's billing portal handles cancelling. Restore on a new device by email (optional, Resend).
- **Ads** (AdSense) only on the results screen, only for free players, only when configured.
- **Guest hosts:** `content/hosts.json` credits a round to a host (`{"14": {"name": "Jane", "handle": "@jane"}}`).
- **Pages:** how to play, host a round, about, privacy, terms and three SEO pages, plus sitemap and robots.

## Stack
Vite + TypeScript (no framework), MapLibre GL JS globe with Natural Earth country shapes (public domain, bundled, no tile server), Cloudflare Pages + Functions (`functions/`), Stripe over REST.

## Commands
```
npm install
npm run dev          # game at http://localhost:5173 with the API built in
npm test             # scoring, dates, schedule and API tests (Stripe mocked)
npm run typecheck
npm run build        # dist/ with the info pages
npm run e2e          # needs `npm run preview` running; plays a round on 13 screen sizes
```

## Questions
`content/questions-*.json` holds 160 fact-checked moments (each with a source link). `scripts/build-rounds.mjs` validates them (no clue may name its ground or city) and schedules 32 days with one easy, two medium-ish and one hard moment a day and five different countries. Add more files named `questions-*.json`; the schedule rebuilds itself. After the last scheduled day the rounds start again from the top, so keep adding moments (guest hosts help).

## Deploy
See [docs/DEPLOY.md](docs/DEPLOY.md).
