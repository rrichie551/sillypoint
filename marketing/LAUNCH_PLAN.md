# Silly Point: 30-day launch plan (zero budget)

**Before anything goes live:** every link in these files uses `https://sillypoint.example`. Buy the domain, then find and replace `sillypoint.example` across all four marketing files and the app's share text.

---

## 1. The idea in one paragraph

The model we are copying (GeoSports, as described by its founder in a Starter Story interview) grew almost entirely through group chats: people played, shared a row of coloured dots, and their friends asked "what's this?". Paid ads did nothing for it. The founder's three levers were (1) a share text that is fun to paste, (2) one daily post that teases a question, and (3) guest hosts, big accounts who write a day's round and then tell their audience about it. Silly Point copies all three for cricket, a sport whose fans already live in WhatsApp groups and argue about grounds and years for fun.

**Our job for 30 days:** get the game into as many cricket group chats as possible, and learn whether people come back tomorrow.

---

## 2. Who we are talking to

| Audience | Where they are | What lands |
|---|---|---|
| India | WhatsApp groups, Instagram, X, YouTube Shorts | IPL and World Cup moments, home grounds (Wankhede, Eden Gardens, Chepauk), friendly rivalry |
| Pakistan | WhatsApp, X, Instagram, Facebook | 1992, Sharjah, PSL, Lahore and Karachi grounds |
| UK | X, Reddit, WhatsApp, Threads | Ashes, county grounds, Test Match Special style humour |
| Australia | X, Reddit, Instagram, TikTok | Ashes, Boxing Day at the MCG, Big Bash |
| South Africa | WhatsApp, X, Facebook | The 438 game, Wanderers, Kingsmead, SA20 |
| New Zealand | Reddit, X, Instagram | 2021 WTC win, Basin Reserve, Eden Park |
| Caribbean | WhatsApp, Instagram, Facebook | Lara, Sobers, Kensington Oval, CPL |
| USA diaspora | WhatsApp, Instagram, Reddit | MLC, the 2024 T20 World Cup games in New York and Texas |

Rule of thumb: **WhatsApp first** for India, Pakistan, South Africa and the Caribbean. **X and Reddit** for the UK, Australia and NZ. Note that TikTok is not available in India, so use Instagram Reels and YouTube Shorts there and TikTok for the other markets.

---

## 3. Timing around fixtures

Daily games grow fastest when the sport is already on everyone's mind. Look up the actual fixture list (ICC and each board's site) and mark these on a calendar:

- **India v Pakistan, any format.** The biggest single moment in the sport. Plan a themed round for match day.
- **Recurring windows that are worth planning around:** the Boxing Day Test (26 December) and New Year Test in Sydney, the IPL season (usually roughly March to May), PSL, The Hundred, Big Bash, SA20, CPL, MLC.
- **ICC events.** The next men's ODI World Cup is in 2027 (South Africa, Zimbabwe, Namibia). Check the confirmed dates before planning content around it.

How to use a fixture:
1. On match day, make one of the five moments about a past game between those two teams.
2. Post that question as the day's teaser in the morning (local time of the bigger audience).
3. Reply to live match threads only when you are adding something (a fact, a stat), never a bare link.

**Launch day itself:** pick a day with a big fixture in the next 3 to 7 days, not on the day. On match day people are busy watching; in the run-up they are already chatting about it.

---

## 4. Week 1, day by day

### Day 0 (before launch)
- Buy the domain, replace `sillypoint.example` everywhere.
- Play the game on a cheap Android phone on mobile data. It must load fast and work with one thumb. Most of India and Pakistan will play this way.
- Check that the share button copies the exact text (`Silly Point No. X · score/1,000`, five dots, the link) and that WhatsApp shows a nice link preview (title, description, image). See STORE_COPY.md for the meta tags.
- Set up free analytics (Plausible, Umami or GA4) with these events: `round_started`, `round_finished`, `share_clicked`, `pro_viewed`, `pro_started`. Without `share_clicked` you cannot measure the one number that matters most.
- Create the accounts: X, Instagram, Threads, a Reddit account (use your real personal account if it has history; new accounts get filtered).
- Line up rounds for the first 14 days. Use the 10 teaser moments in POSTS.md as one of the five in rounds 1 to 10, so the daily post matches the game.

### Day 1: friends only (soft launch)
- Send the WhatsApp forward (POSTS.md) to 10 to 20 friends who love cricket, one by one, not to a group. Ask one question: "Did anything confuse you?"
- Watch people play if you can (sit next to someone, or ask for a screen recording). Note where they hesitate.
- Do not post publicly yet.

### Day 2: fix and widen
- Fix the top 2 or 3 things friends tripped over.
- Ask those friends to drop their score into one cricket group each, only if they enjoyed it. The share text does the explaining.
- Start the daily teaser post on X, Instagram stories and Threads (POSTS.md, question 1 or 2). Do it every day from now on, at the same time.

### Day 3: public launch on X
- Post a strong cricket post first that stands alone without the game: a thread or single post about a famous moment, a ground, or a "where did this happen?" photo. Make it good enough to be shared on its own merits.
- If it gets traction, reply to it with the launch post ("by the way, I made a game about this", POSTS.md). This copies the GeoSports launch: the reply rides the attention the first post earned.
- If it does not take off, that is fine. Post the launch post directly the next morning.
- Post on LinkedIn the same day (POSTS.md). Founders and cricket fans in tech share these.

### Day 4: Reddit
- Read r/Cricket's sidebar rules and any pinned self-promotion rules first. If they are unclear, message the moderators before posting and ask whether a free game post is OK, and on which day.
- Post the r/Cricket post (POSTS.md) only if allowed. Reply to every comment for the first few hours.
- Country cricket subreddits: check each one exists, read its rules, and post only where self-promotion is allowed or the mods say yes. Space them out over the week, one per day at most.
- r/WebGames is a natural fit for a free browser game. Check its rules too.

### Day 5: Discords and communities
- Join 3 to 5 active cricket Discords (fantasy cricket, fan servers, club servers). Spend the day being a normal member.
- Where there is a self-promo or games channel, share the game with one line. Where there isn't, ask a moderator.
- Offer servers a "server round": you set a day's moments around their team, and they get a credit line.

### Day 6: first guest-host DMs
- Look at who liked, replied to or reposted your posts this week. Any cricket creator, writer or stats account among them goes on the tracker (HOST_OUTREACH.md).
- Send the first DM to 5 of them. Aim for hosts in different countries.

### Day 7: review
- Pull the numbers (section 8). Write down: players per day, share rate, D1 return.
- Read every message and comment you got. Make a short list of what to fix.
- Decide which platform felt alive. Put more of week 2 there.

---

## 5. Weeks 2 to 4

### Week 2: guest hosts and habits
- Keep the daily teaser post, every day, same time.
- Send 10 more guest-host DMs (follow-ups per HOST_OUTREACH.md). Goal: first guest round published by the end of the week.
- Publish the first SEO landing page (STORE_COPY.md, "cricket grounds quiz").
- Submit to directories (section 7), two or three a day.
- Post 2 or 3 Reels/Shorts/TikToks (POSTS.md scripts).

### Week 3: fixture push
- Plan a themed round around the biggest fixture this week. Tell any hosts from those countries in advance so they can share on the day.
- Publish the second and third SEO pages.
- Try one "friend league" idea in groups: "Post your score here every day this week, lowest buys chai." You start it in your own groups; others will copy the format.
- Keep 3 Reels/Shorts per week. Reuse what worked.

### Week 4: tidy, measure, decide
- Make sure guest rounds run at least twice this week.
- Look at Pro: how many people saw the Pro screen, how many started. Adjust copy if needed (STORE_COPY.md), not the price, until you have more data.
- Write a short post about what you learned in month 1 (honest numbers only, if you want to share them). Indie maker audiences on X and LinkedIn like these, and it brings a second wave.
- Plan month 2 around the next fixture calendar.

---

## 6. The daily post (do this every day)

GeoSports reports about 2% of traffic from its daily post, so it is not the main driver. Its value is that it keeps the game visible, reminds existing players, and gives hosts and fans something to repost.

- **What:** one of today's five moments as a teaser, without the answer (POSTS.md has 10 ready).
- **Where:** X post, Instagram story (with link sticker), Threads post. Same text, adjusted per app.
- **When:** pick one time and stick to it. A good starting point is morning in India (around 8 to 9 am IST), which also catches late evening in Australia and early morning in the UK. Test a second slot later.
- **Answer:** never post the answer on the same day. If you want, reply to yesterday's teaser with the answer and the "extra fact" from the round.
- **Format:** clue, a question ("Where on Earth was this?"), the link. Nothing else.

---

## 7. Directories that fit a free web game

Submit once, honestly, with the same short description (STORE_COPY.md). Check each one is still active and its rules before submitting.

- **Product Hunt.** Launch on a weekday, early Pacific time. Ask friends to look, not to upvote on command (Product Hunt penalises that).
- **Hacker News "Show HN".** Only if you want feedback from builders. Be plain: what it is, how you built it, what you would like feedback on.
- **itch.io.** Accepts browser games and links to web games. A small page with a GIF and the link.
- **Indie Hackers.** Post as a build story, not an ad.
- **Lists of daily games and Wordle-style games.** Several sites and blogs keep these lists. Search for them, and email the authors a one-line note with the link.
- **r/WebGames** (see Reddit rules above).

---

## 8. SEO pages to add

Search will be slow (months, not weeks), so start early and keep pages useful on their own.

1. `/cricket-grounds-quiz`
2. `/cricket-geography-game`
3. `/daily-cricket-trivia`
4. `/archive` (list of past round numbers and dates; playing them is Pro, but the page itself can be indexed)
5. `/hosts` and `/hosts/[name]`: a page per guest host with their round. Hosts will link to their own page, which helps.
6. Later, one page per famous ground (e.g. "Eden Gardens: 5 famous moments") using the question bank. Only do this once the first pages show search impressions.

Outlines for pages 1 to 3 are in STORE_COPY.md.

---

## 9. Metrics to watch

Track these from day 1, weekly in a simple spreadsheet. The targets are starting goals to aim for, not predictions.

| Metric | How to measure | Starting goal | What to do if low |
|---|---|---|---|
| **Share rate** | `share_clicked` ÷ `round_finished` | 25%+ (GeoSports reports 53%) | Make the share button bigger and the first thing on the results screen; make sure the text pastes cleanly in WhatsApp |
| **Finish rate** | `round_finished` ÷ `round_started` | 80%+ | Something in the five moments is confusing or slow; watch people play |
| **D1 return** | Played yesterday and today ÷ played yesterday | 30%+ | Add "next round in 7h 12m" on the results screen; check rounds are fun, not obscure |
| **D7 return** | Played on day 1 and again on day 7 | 15%+ | Streaks, friend leagues, a stronger daily post |
| **Players per day** | Unique `round_started` | Up and to the right | Look at where new players came from (referrers) |
| **Pro conversion** | `pro_started` ÷ unique players in the month | 0.5% to 1% to begin | Check the Pro screen is easy to find from the archive, not pushed; improve copy |
| **Where players come from** | Referrer / UTM | n/a | Put more time where players come from |

Notes:
- Share rate is the number that decides whether this grows. Fix it before anything else.
- A WhatsApp share usually shows as "direct" traffic. A rise in direct traffic after you share in groups is the signal.
- Use UTM tags on links in your own posts (`?utm_source=x`, `?utm_source=reddit`, etc.) but keep the share text link clean.

---

## 10. Money, without getting in the way

- The daily round stays free and fast. Never put an ad or a Pro screen between a player and today's five moments.
- Ads appear only on the results screen for free players, below the score and share button.
- Pro is offered where a player has already shown they want more: when they tap an older round in the archive, or tap "Practice". One clear screen, a close button, no countdown timers.
- Guest-host days are good days to mention Pro once, gently ("Liked this? Every past round, including other hosts' days, is in Pro").

---

## 11. Things to avoid

- Buying followers, upvotes or reviews.
- Posting the same link in many groups or subreddits on the same day. It reads as spam and gets accounts banned.
- Using team logos, player photos or broadcast footage you do not have rights to. Use your own screenshots, maps and text.
- Hosts being paid or given free Pro without saying so. If you ever give a host anything of value, ask them to disclose it as their country's advertising rules require (for example ASCI guidelines in India and FTC guidance in the US).
- Claiming player numbers you do not have.
