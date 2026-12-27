create table public.messages (
  id bigint generated always as identity primary key,
  sender uuid not null default auth.uid(),
  recipient uuid not null,
  sender_name text not null,
  body text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now()
);
alter table public.messages enable row level security;
create policy "read own" on public.messages for select to authenticated using (auth.uid() in (sender, recipient));
create policy "send as self" on public.messages for insert to authenticated with check (auth.uid() = sender);
