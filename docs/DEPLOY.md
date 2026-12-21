# Deploying Silly Point

Everything runs on Cloudflare's free plan (commercial use is allowed). Stripe takes payments. Nothing here costs money until you choose to buy a domain or a paid plan.

## 1. Domain
Buy the domain you pick (for example from Cloudflare Registrar, which sells at cost). Then replace `https://sillypoint.example` in `wrangler.toml` (`SITE_URL`) and in the build settings (`VITE_SITE_URL`), and `hello@sillypoint.example` (`SITE_EMAIL`).

## 2. Cloudflare Pages
1. Cloudflare dashboard > Workers & Pages > Create > Pages > Connect to Git > pick this repo.
2. Build command `npm run build`, output folder `dist`.
3. Build environment variables: `VITE_SITE_URL`, `SITE_EMAIL` (and later `VITE_ADSENSE_CLIENT`, `VITE_ADSENSE_SLOT`). Node 22.
4. Settings > Variables and secrets: `TOKEN_SECRET` (a long random string, e.g. `openssl rand -hex 32`). `LAUNCH_DATE`, `PRICE_LABEL_*` and `TRIAL_DAYS` come from `wrangler.toml`.
5. Custom domains > add your domain.

Free-plan limit: about 100,000 function calls a day, and each player uses about three. Past roughly 30,000 players a day, switch to Workers Paid ($5 a month).

## 3. Score comparison (optional, free)
```
npx wrangler d1 create sillypoint
npx wrangler d1 execute sillypoint --remote --file=schema.sql
```
Paste the database id into `wrangler.toml` and uncomment the `[[d1_databases]]` block. Without it the game works and the "Beat today" box shows a dash.

## 4. Stripe (Pro)
1. Products > Add product "Silly Point Pro" with two recurring prices: monthly ($2.99) and yearly ($19.99). Copy both `price_...` ids.
2. Developers > API keys: create a restricted key with write access to Checkout Sessions, Customers (read), Subscriptions (read) and Customer portal; or use the secret key.
3. Settings > Billing > Customer portal: turn on "Cancel subscription" and "Update payment method". Set the return link to your site.
4. Add secrets `STRIPE_SECRET_KEY`, `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_YEARLY`. Make `PRICE_LABEL_*` match the prices. `TRIAL_DAYS` = 7 shows "7 days free"; 0 turns trials off.
5. Test first with test-mode keys and card 4242 4242 4242 4242, then switch to live keys.
6. Optional: turn on Adaptive Pricing in Stripe so players see local currency.

Note for India: card networks' e-mandate rules make recurring charges on Indian cards fail more often. The yearly plan suffers least. Watch failed payments in Stripe and consider a one-off "season pass" price later if it's a problem.

Restore by email (optional): create a free Resend account, verify your domain, then add `RESEND_API_KEY` and `MAIL_FROM`.

## 5. Ads
Apply to Google AdSense once the site is live with its pages. AdSense requires a consent message for visitors in the EEA, UK and Switzerland: set it up in AdSense > Privacy & messaging (Google's own consent tool), no code change needed. When approved, create a responsive display unit and set `VITE_ADSENSE_CLIENT` (ca-pub-...) and `VITE_ADSENSE_SLOT`, then redeploy. The build writes `ads.txt` for you. Later, at higher traffic, programmatic networks (Ezoic, Playwire, Raptive) pay more.

## 6. Analytics
Cloudflare Web Analytics (free, no cookies): Analytics > Web Analytics > add site; it can inject automatically on Pages.

## 7. Before launch
- Set `LAUNCH_DATE` to launch day (round No. 1).
- Play a round on your phone, share it to yourself on WhatsApp, check the link preview.
- Buy Pro with a test card, check the archive opens, then cancel from "Manage or cancel plan".
