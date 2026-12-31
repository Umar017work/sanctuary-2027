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
