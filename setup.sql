-- Run once in Supabase > SQL Editor. Also turn on Authentication > Sign In / Providers > Anonymous sign-ins.
create table public.games (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid(),
  title text not null check (char_length(title) between 1 and 50),
  author text not null check (char_length(author) between 1 and 20),
  data jsonb not null check (pg_column_size(data) < 1000000),
  created_at timestamptz not null default now()
);
alter table public.games enable row level security;
create policy "anyone can read" on public.games for select using (true);
create policy "publish own" on public.games for insert to authenticated with check (owner = auth.uid());
create policy "update own" on public.games for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy "delete own" on public.games for delete to authenticated using (owner = auth.uid());
