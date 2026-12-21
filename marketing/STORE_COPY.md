# Silly Point: site and store copy

`SITE_URL = https://sillypoint.example` (placeholder; replace with the real domain once bought, in the meta tags, canonical URLs, sitemap and share text).

Voice: calm, warm, a little dry. Like a good cricket commentator: knows a lot, doesn't shout.

---

## 1. Meta title and description

Titles are kept under 60 characters and descriptions under 155 so they don't get cut off in search results.

### Home page

**Title options**
1. `Silly Point: the daily cricket map game`
2. `Silly Point: where did it happen? A daily cricket game`
3. `Silly Point: daily cricket trivia on a globe`

**Description options**
1. `Five famous cricket moments a day. Tap the globe where each one happened. Free, no sign-up, new round every midnight.`
2. `Dhoni's six, Warne's ball to Gatting, the 438 game. Can you point to where they happened? A free daily cricket game.`
3. `A daily cricket geography game. Read the moment, tap the map, score up to 1,000. Two minutes, no account needed.`

Recommended: title 1 with description 1.

### Link preview (WhatsApp, X, iMessage)

This is what people see when someone pastes the link in a group chat, so it matters more than the search snippet.

```html
<meta property="og:title" content="Silly Point: the daily cricket map game">
<meta property="og:description" content="Five famous cricket moments. Tap where they happened. Free, two minutes.">
<meta property="og:image" content="https://sillypoint.example/og.png">
<meta property="og:url" content="https://sillypoint.example">
<meta name="twitter:card" content="summary_large_image">
```

`og.png` (1200×630): cream background, the globe with a red ball-dot on it, "Silly Point" in the serif headline, and the line "Where did it happen?". Keep text large; WhatsApp shows it small.

Share text (already in the app):
```
Silly Point No. 12 · 812/1,000
🟢🟢🟡🟢🔴
sillypoint.example
```

### Directory one-liner (Product Hunt, itch.io and others)

- **Tagline (under 60 chars):** `A daily cricket game played on a globe`
- **Short description:** `Every day, five famous cricket moments. Tap the globe where each one happened; the closer you are, the more you score. Free to play daily, no sign-up, made for sharing in group chats.`

---

## 2. SEO landing pages

Each page should be useful by itself, with a big "Play today's round" button near the top. Link each page to the other two and to the home page. Add FAQ structured data (JSON-LD `FAQPage`) using the questions on each page.

### Page 1: `/cricket-grounds-quiz`

- **Title:** `Cricket grounds quiz: can you place the famous grounds?`
- **Description:** `Test how well you know the world's cricket grounds. A free daily quiz: five famous moments, you tap where they happened.`
- **H1:** Cricket grounds quiz
- **Intro (2 to 3 sentences):** Most fans know the moment. Fewer know exactly where it happened. Silly Point gives you five famous moments a day and you place each one on the globe.
- **Button:** Play today's round
- **H2: How it works.** Read the clue, tap the map, see how close you were. Scoring tiers: Middled it, Good length, Edged, Wide.
- **H2: Famous grounds you'll meet.** Short paragraphs (2 lines each) on 8 to 10 grounds from the question bank: Lord's, the MCG, Eden Gardens, Wankhede, Kensington Oval, the Wanderers, Gaddafi Stadium, Basin Reserve, Galle, Sharjah. One famous moment per ground. Do not give away the current day's answers.
- **H2: Try one now.** A single sample question from an old round (not today's), with the answer behind a "Show answer" tap.
- **H2: Questions.** 3 to 4 FAQs from section 3.
- **Footer links:** cricket geography game, daily cricket trivia, archive.

### Page 2: `/cricket-geography-game`

- **Title:** `Cricket geography game: famous moments on a map`
- **Description:** `A free cricket geography game. Five moments a day from Tests, ODIs and T20s around the world. Tap the globe, score up to 1,000.`
- **H1:** A cricket geography game
- **Intro:** Cricket is played from Antigua to Auckland. Silly Point turns that into a daily game: read a moment, find it on the map.
- **Button:** Play today's round
- **H2: Why geography makes cricket trivia harder (and better).** Being 50 km out still scores well; being on the wrong continent does not. Explain the distance scoring in plain words.
- **H2: Moments from every cricket country.** A short list by region (England, Australia, India, Pakistan, Sri Lanka, Bangladesh, South Africa, New Zealand, the Caribbean, Zimbabwe, Ireland, Afghanistan, USA) with one moment each, written as clues without answers.
- **H2: Play with friends.** How the share text works; suggest a group chat league.
- **H2: Questions.** 3 to 4 FAQs.

### Page 3: `/daily-cricket-trivia`

- **Title:** `Daily cricket trivia: five moments, one globe`
- **Description:** `New cricket trivia every day at midnight. Five famous moments, tap where they happened. Free, no account, about two minutes.`
- **H1:** Daily cricket trivia
- **Intro:** A new round every day at midnight, your time. Five moments, about two minutes, and a score to post in the group.
- **Button:** Play today's round
- **H2: Today's round.** Round number, date, and (on guest days) "Today's round by @name". No answers.
- **H2: What's in a round.** Mix of eras and formats, men's and women's cricket, famous and surprising.
- **H2: Guest hosts.** Cricket writers and creators sometimes set the day's five. Link to `/hosts`.
- **H2: Missed a day?** Yesterday's round is free. Every older round is in Pro (one line, link to Pro, no pressure).
- **H2: Questions.** 3 to 4 FAQs.

---

## 3. FAQ answers

**How do I play?**
You get five famous cricket moments. For each one, tap the place on the globe where you think it happened. The closer you are, the more points you get: up to 200 per moment, 1,000 a day.

**What do the coloured dots mean?**
Green is Middled it (very close). Yellow is Good length. Orange is Edged. Red is Wide (a long way off).

**When does the new round start?**
At midnight in your local time.

**Do I need an account?**
No. Just open the site and play. Your scores are saved in your browser on that device.

**Is it free?**
Yes. Today's round and yesterday's round are always free. Pro is optional and adds every past round, unlimited practice and no ads.

**Why are there ads?**
Ads help keep the daily game free. They appear only on the results screen for free players, never while you're playing. Pro removes them.

**Can I play old rounds?**
Yesterday's round is free. Every round before that is part of Pro.

**Who writes the moments?**
Most rounds are written by me. Some days are written by guest hosts, cricket creators and journalists, and their name is shown on the round.

**Can I host a round?**
Yes, I'd love that. Send me a message with five moments you'd pick, and I'll send you the short brief.

**I think an answer is wrong.**
Please tell me. Every fact is checked, but if something slipped through I'll fix it and thank you for it.

**Why "Silly Point"?**
It's a fielding position, very close to the batter. And in this game, you point on a map.

**How do I cancel Pro?**
Open the Pro screen and tap "Manage or cancel plan". That opens Stripe's secure billing page, where you can cancel in a couple of taps. You keep Pro until the end of the period you paid for.

---

## 4. Pro copy

Rules: honest, short, no countdown timers, no "only today" pressure, a clear close button. Show Pro when someone taps an older round or Practice, and as one quiet line on the results screen. Never before or during today's round.

### Pro screen (with free trial)

The app shows a trial only when `TRIAL_DAYS` is set above 0. The copy below assumes 7 days; match the number to whatever you set.

> **Silly Point Pro**
>
> For when five a day isn't enough.
>
> - Every past round, from No. 1
> - Unlimited practice rounds
> - No ads
>
> **$19.99 a year** (about $1.67 a month)
> or $2.99 a month
>
> [ Start 7-day free trial ]
>
> You won't be charged until the trial ends. Cancel any time before then and you pay nothing.
>
> Not now

### Pro screen (no trial)

> **Silly Point Pro**
>
> Play every round you've missed.
>
> - Every past round, from No. 1
> - Unlimited practice rounds
> - No ads
>
> **$19.99 a year** or **$2.99 a month**
>
> [ Get Pro ]
>
> Cancel any time. Today's round stays free either way.
>
> Not now

### Archive lock (when a free player taps an old round)

> **Round No. 7 is part of Pro.**
> Pro unlocks every past round, unlimited practice and no ads.
> [ See Pro ]   [ Back to today ]

### Results screen line (free players, below the share button)

> Want more? Every past round is in Pro.

### Guest-host day line

> Liked today's host? Every past round, including other hosts' days, is in Pro.

### After purchase

> **You're Pro. Thank you.**
> Every past round is open, practice is unlimited, and the ads are gone. Supporting a game made by one person really does help.

### Cancellation confirmation

> Your Pro plan is cancelled. You'll keep Pro until [date]. After that, today's and yesterday's rounds stay free. Thanks for playing.

**Pricing note for the owner:** many players will be in India and Pakistan, where $2.99 a month is a lot. Stripe can charge in many local currencies (check which ones your account supports); consider a lower local price, for example in INR, once you see where Pro sign-ups come from. Make sure the prices on this screen always match Stripe exactly.
