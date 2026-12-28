-- 1) Put your own long secret on the next marked line, then run this whole file once (after avatars.sql).
create table public.rold_secret (key text primary key);
alter table public.rold_secret enable row level security;
insert into public.rold_secret values ('CHANGE-ME-to-your-admin-key'); -- <- change

create table public.wallets (uid uuid primary key, rolds int not null default 0 check (rolds >= 0), streak int not null default 0, last date);
create table public.owned (uid uuid not null, item text not null, primary key (uid, item));
alter table public.wallets enable row level security;
alter table public.owned enable row level security;
create policy "read own wallet" on public.wallets for select to authenticated using (auth.uid() = uid);
create policy "read own items" on public.owned for select to authenticated using (auth.uid() = uid);
alter table public.avatars add column hat text;

create function public.claim_daily() returns int language plpgsql security definer set search_path = public as $$
declare w wallets; today date := (now() at time zone 'utc')::date; s int; gain int;
begin
  insert into wallets (uid) values (auth.uid()) on conflict do nothing;
  select * into w from wallets where uid = auth.uid() for update;
  if w.last = today then return 0; end if;
  s := case when w.last = today - 1 then w.streak % 7 + 1 else 1 end;
  gain := (array[2,4,6,8,10,20,50])[s];
  update wallets set rolds = rolds + gain, streak = s, last = today where uid = auth.uid();
  return gain;
end $$;

create function public.buy(p_item text) returns void language plpgsql security definer set search_path = public as $$
declare price int := case p_item when 'tophat' then 4 when 'bucket' then 6 end;
begin
  if price is null then raise exception 'No such item'; end if;
  insert into owned values (auth.uid(), p_item) on conflict do nothing;
  if not found then raise exception 'You already own this'; end if;
  update wallets set rolds = rolds - price where uid = auth.uid() and rolds >= price;
  if not found then raise exception 'Not enough Rolds'; end if;
end $$;

create function public.wear(p_item text) returns void language plpgsql security definer set search_path = public as $$
begin
  if p_item is not null and not exists (select 1 from owned where uid = auth.uid() and item = p_item) then raise exception 'You do not own this'; end if;
  update avatars set hat = p_item where uid = auth.uid();
end $$;

create function public.give_rolds(p_key text, p_target uuid, p_amount int) returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from rold_secret where key = p_key and key not like 'CHANGE-ME%') then raise exception 'Wrong admin key'; end if;
  insert into wallets (uid, rolds) values (p_target, greatest(p_amount, 0))
    on conflict (uid) do update set rolds = greatest(wallets.rolds + p_amount, 0);
end $$;
