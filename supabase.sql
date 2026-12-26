-- Money Tracker · chmura (Supabase)
-- Uruchom raz: Supabase Dashboard → SQL Editor → New query → wklej wszystko → Run.

create table if not exists public.vaults (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.vaults enable row level security;

drop policy if exists "vaults_select_own" on public.vaults;
create policy "vaults_select_own" on public.vaults
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "vaults_insert_own" on public.vaults;
create policy "vaults_insert_own" on public.vaults
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "vaults_update_own" on public.vaults;
create policy "vaults_update_own" on public.vaults
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "vaults_delete_own" on public.vaults;
create policy "vaults_delete_own" on public.vaults
  for delete to authenticated using (auth.uid() = user_id);

grant select, insert, update, delete on table public.vaults to authenticated;
revoke all on table public.vaults from anon;
