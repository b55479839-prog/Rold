create table public.reports (
  id bigint generated always as identity primary key,
  reporter uuid not null default auth.uid(),
  game text, target uuid, target_name text,
  reason text not null check (char_length(reason) <= 40),
  details text check (char_length(details) <= 3000),
  done boolean not null default false,
  created_at timestamptz not null default now());
alter table public.reports enable row level security;
create policy "send own report" on public.reports for insert to authenticated with check (auth.uid() = reporter and not done);
grant insert on public.reports to authenticated;

create function public.admin_reports(p_key text, p_done bigint default null) returns json
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from rold_secret where key = p_key) then raise exception 'Wrong admin key'; end if;
  if p_done is not null then update reports set done = true where id = p_done; end if;
  return (select coalesce(json_agg(r order by r.created_at desc), '[]'::json) from reports r where not r.done);
end $$;

create function public.delete_game(p_id text, p_key text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from games where id::text = p_id and owner = auth.uid())
     and not exists (select 1 from rold_secret where key = p_key) then raise exception 'Not allowed'; end if;
  delete from votes where game::text = p_id;
  if to_regclass('public.comments') is not null then execute 'delete from comments where game::text = $1' using p_id; end if;
  delete from games where id::text = p_id;
end $$;
grant execute on function public.admin_reports(text, bigint), public.delete_game(text, text) to anon, authenticated;
