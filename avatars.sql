create table public.avatars (
  uid uuid primary key default auth.uid(),
  colors int[] not null check (cardinality(colors) = 6)
);
alter table public.avatars enable row level security;
create policy "anyone signed in can see" on public.avatars for select to authenticated using (true);
create policy "add own" on public.avatars for insert to authenticated with check (auth.uid() = uid);
create policy "change own" on public.avatars for update to authenticated using (auth.uid() = uid) with check (auth.uid() = uid);
