-- Sanctuary 2027 — Private Two-User Vault Schema (Supabase / PostgreSQL)
-- Run this once in your Supabase Dashboard → SQL Editor.
-- Row Level Security (RLS) guarantees each authenticated user can ONLY read/write their own row.

create table if not exists public.user_vaults (
  user_id uuid primary key references auth.users (id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_vaults enable row level security;

-- Ensure authenticated users have table-level privileges (RLS still restricts to own row)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.user_vaults to authenticated;

-- Drop existing policies safely if re-running
drop policy if exists "Users read own vault" on public.user_vaults;
drop policy if exists "Users insert own vault" on public.user_vaults;
drop policy if exists "Users update own vault" on public.user_vaults;
drop policy if exists "Users delete own vault" on public.user_vaults;

create policy "Users read own vault"
  on public.user_vaults
  for select
  using (auth.uid() = user_id);

create policy "Users insert own vault"
  on public.user_vaults
  for insert
  with check (auth.uid() = user_id);

create policy "Users update own vault"
  on public.user_vaults
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users delete own vault"
  on public.user_vaults
  for delete
  using (auth.uid() = user_id);

-- Optional: Enable instant Realtime cross-device sync (phone <-> laptop)
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'user_vaults'
  ) then
    alter publication supabase_realtime add table public.user_vaults;
  end if;
end $$;

-- =============================================================================
-- Background Web Push Notifications (Free — works even when app is closed!)
-- =============================================================================

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  timezone text not null default 'Asia/Kolkata',
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, endpoint)
);

alter table public.push_subscriptions enable row level security;

grant select, insert, update, delete on table public.push_subscriptions to authenticated;

drop policy if exists "Users read own push subscriptions" on public.push_subscriptions;
drop policy if exists "Users insert own push subscriptions" on public.push_subscriptions;
drop policy if exists "Users update own push subscriptions" on public.push_subscriptions;
drop policy if exists "Users delete own push subscriptions" on public.push_subscriptions;

create policy "Users read own push subscriptions"
  on public.push_subscriptions
  for select
  using (auth.uid() = user_id);

create policy "Users insert own push subscriptions"
  on public.push_subscriptions
  for insert
  with check (auth.uid() = user_id);

create policy "Users update own push subscriptions"
  on public.push_subscriptions
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users delete own push subscriptions"
  on public.push_subscriptions
  for delete
  using (auth.uid() = user_id);

-- Deduplication log so each block notifies at most once per day.
-- RLS is enabled with NO client policies — only the Edge Function (service_role) accesses it.
create table if not exists public.sent_push_log (
  user_id uuid not null references auth.users (id) on delete cascade,
  local_date text not null,
  block_id text not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, local_date, block_id)
);

alter table public.sent_push_log enable row level security;

-- =============================================================================
-- Automatic 5-minute scheduler (run this AFTER deploying Edge Function send-checkins)
-- Also keeps the Supabase free-tier project from pausing after 7 days!
--
-- 1. In Supabase Dashboard -> Database -> Extensions, enable "pg_cron" and "pg_net".
-- 2. Replace YOUR_PROJECT_REF and YOUR_CRON_SECRET below, then run this block once:
--
-- select cron.schedule(
--   'sanctuary-send-checkins',
--   '*/5 * * * *',
--   $$
--   select net.http_post(
--     url := 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/send-checkins',
--     headers := jsonb_build_object(
--       'Content-Type', 'application/json',
--       'x-cron-secret', 'YOUR_CRON_SECRET'
--     ),
--     body := '{}'::jsonb
--   );
--   $$
-- );
-- =============================================================================
