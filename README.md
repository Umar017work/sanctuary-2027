# Sanctuary 2027 — Private Personal Development Diary

A calm, visually refined, **100% private** virtual diary built for two individuals (e.g., one in India and one in Pakistan) with **completely separate accounts, editable goals, and USD-first currency** (plus optional INR / PKR conversion).

## Features
- **Total Privacy (Zero Cross-Visibility):** Every login has its own isolated vault. Neither user can see the other's diary, habits, finances, or trades.
- **100% Editable Goals & Roadmap:** Rename/add/delete pillars, habits, weekly frequencies, minimum-commitment bad-day rules, 4 implementation stages, milestones, daily schedules, and recovery protocols.
- **USD-First Currency:** All financial targets, budgets, payouts, and trading stats use **USD ($)** by default, with optional toggleable previews in **INR (₹)** or **PKR (Rs)** using editable exchange rates.
- **Modules Included:**
  - **Today Dashboard:** Bento command center, daily completion ring, Bad-Day Mode toggle, pillar rings, 14-day momentum chart, 365-day 2027 consistency heatmap, quick journal.
  - **Daily Diary & Schedule:** Mood/energy/focus sliders, wake/sleep times, phone screen time, guided prompts, searchable archive, and editable daily schedule.
  - **2027 Roadmap & Goals:** Gradual 4-stage progression (Jan → Feb–Mar → Apr–Jun → Jul–Dec), editable milestones & recovery rules.
  - **Trading Accountability:** Funded accounts, execution-score-vs-P&L chart, emotion flags (FOMO/Revenge alerts), risk checklist. (Can be hidden in Settings for a non-trader!)
  - **Money & Wealth Builder:** Priority #1 Emergency Reserve gate (locks investing/gold visually until reserve hits 100%), payout allocation calculator, spending limits, anti-impulse rules, cashflow & category charts.
  - **Reading & Growth:** Editable library, progress sliders, yearly target ring, notes & ratings.
  - **Reviews & Year-End Evaluation:** Interactive 7-day habit matrix, weekly review, monthly report, printable Dec 31 evaluation + life balance radar chart.
  - **Settings & Backups:** Midnight Obsidian (Dark) / Warm Paper (Light) theme, JSON Export/Import backup, optional Supabase cloud sync.

## Local Development
```bash
npm install
npm run dev
```

## Deploying to GitHub Pages
1. Push this repo to GitHub on branch `main`.
2. In your GitHub repo → **Settings → Pages → Source**, choose **GitHub Actions**.
3. The included workflow (`.github/workflows/deploy.yml`) builds and deploys automatically on every push.

## Enabling Cloud Login & Cross-Device Sync (Supabase Free Tier)
GitHub Pages only hosts static files, so to sync your private diary across phones and laptops:
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run the contents of [`supabase/schema.sql`](supabase/schema.sql).
   - This enables **Row Level Security (`auth.uid() = user_id`)** so both accounts are strictly isolated at the database level.
3. Copy your **Project URL** and **Anon Public Key** from **Project Settings → API**.
4. Either:
   - Add them in your GitHub repo under **Settings → Secrets and variables → Actions** as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (recommended), **OR**
   - Paste them directly inside **Settings → Cloud Sync** in the app.
5. Sign up both accounts with email & password, then in **Supabase → Authentication → Providers → Email** you can optionally disable public signups so nobody else can create an account.

*(Without Supabase configured, the app works immediately in **Local Private Vault** mode with salted SHA-256 password hashing per user in the browser.)*

## Enabling Background Phone Notifications (Free Web Push)
To receive check-in notifications directly from Sanctuary 2027 even when the app is closed or your phone is locked (no Telegram, no extra apps):
1. **Run the updated SQL:** Open **Supabase → SQL Editor** and re-run [`supabase/schema.sql`](supabase/schema.sql) to create `push_subscriptions` and `sent_push_log`.
2. **Generate free VAPID keys:**
   ```bash
   node scripts/generate-vapid.mjs
   ```
   - Add `VITE_VAPID_PUBLIC_KEY` to your **GitHub repo → Settings → Secrets and variables → Actions**.
   - Add `VAPID_KEYS_JSON`, `CRON_SECRET`, and `VAPID_SUBJECT` to **Supabase → Edge Functions → Secrets**.
3. **Deploy the Edge Function:**
   ```bash
   npx supabase functions deploy send-checkins --no-verify-jwt
   ```
   *(Or create a function named `send-checkins` in the Supabase Dashboard, paste [`supabase/functions/send-checkins/index.ts`](supabase/functions/send-checkins/index.ts), and disable **Verify JWT**.)*
4. **Enable the 5-minute scheduler:** In **Supabase → Database → Extensions**, enable **`pg_cron`** and **`pg_net`**, then run the commented `select cron.schedule(...)` block at the bottom of [`supabase/schema.sql`](supabase/schema.sql) with your project URL and `CRON_SECRET`. *(This also prevents the Supabase free project from pausing after 7 days!)*
5. Push your code to `main`, open the live app on your phone (on iPhone, add it to Home Screen via Safari → Share → **Add to Home Screen**), go to **Check-In**, toggle **Alerts ON**, and tap **Send Test**.
