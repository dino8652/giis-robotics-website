# Launch checklist: giisrobotics.com on Vercel

Do these in order. Anything marked **you** needs your own login; nobody else can do it for you.

## 1. Upstash (rate limits). Required: without it, sign-in and REV's AI stay off on purpose
1. **you** Sign up free at upstash.com and create a **Redis** database. Pick the region closest to Singapore if offered.
2. Open the database and copy the two values under **REST API**: `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
3. **you** Add both to `.env.local` (copy from `.env.example` for the names).

## 2. Vercel project
1. Put the code on GitHub (the folder is already a git repository; commit when you are ready).
2. **you** In vercel.com choose **Add New → Project**, import the repo.
3. In a terminal in the project folder, once:
   ```
   npx vercel login
   npx vercel link
   ```
4. Check what will be sent (shows names only, never values):
   ```
   bash scripts/vercel-env.sh
   ```
5. Send the Production settings (including `SITE_URL=https://www.giisrobotics.com`):
   ```
   bash scripts/vercel-env.sh --go
   ```
6. Set up Preview (test links) with fresh secrets and **no** Resend key, so a test deployment can never email real members:
   ```
   bash scripts/vercel-env.sh --preview
   ```
7. **you** `giisrobotics.com` is already attached to the Vercel project. Its DNS is at Cloudflare, so in Cloudflare → DNS add the records Vercel lists under Settings → Domains for `giisrobotics.com` and `www`, and set each to **DNS only** (grey cloud, not proxied). Vercel's Domains page turns green when it works.
8. Redeploy so the settings take effect.

## 3. Spending limits (limits damage if a key ever leaks)
Dashboard labels change, so look for "limits", "budget" or "credits":
- **OpenRouter:** set a credit limit on the API key (or a low account balance).
- REV also caps itself at `REV_DAILY_CAP` AI calls a day (300 by default).

## 4. Parental consent for under-13s
Give `docs/privacy-summary-for-teacher.md` to a teacher or the school office and ask them to confirm the sign-up wording and the tick-box for under-13s fit GIIS and Singapore's PDPA rules. Change the sign-up text if they ask.

## 5. Security policy: turn on enforcement after a week
The Content-Security-Policy runs in report-only mode, so it only logs. After a week on the live site:
1. Open the live site in Chrome, DevTools → Console, and click through the home page, events, sign-in, account and a pass page. Look for messages starting "Content Security Policy" or "Refused to…".
2. If there are none, add `CSP_MODE=enforce` in Vercel → Settings → Environment Variables (Production) and redeploy. No code change is needed.
3. If something is blocked, tell me what the message says and I will adjust the policy before you enforce it.

## 6. Final checks on the live site
- Sign in with a real email from another device; the code should arrive within a minute.
- Open the account page, change the card finish, and download your data.
- Scan a card's QR with a phone: it should show "Valid Club Pass" with a first name and initial only.
- Send the weekly email as a test before relying on the Monday job: `/api/newsletter/send?dry=1` with `Authorization: Bearer <CRON_SECRET>` builds it without sending.

## Still on your list
- Old keys pasted in earlier chats (OpenRouter, a Resend key; Groq is no longer used, so its key can simply be deleted in Groq's dashboard) remain valid until you delete them in each dashboard.
- `giisrobotics.club` (Namecheap) renews on 30 Nov 2026. Decide whether to keep it as a redirect to `giisrobotics.com`; if not, let it lapse.
