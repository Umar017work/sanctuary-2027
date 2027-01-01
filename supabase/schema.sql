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
