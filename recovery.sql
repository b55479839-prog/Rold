create function public.admin_reset_password(p_key text, p_name text, p_password text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare login text := 'u' || substr(encode(digest(lower(trim(p_name)), 'sha256'), 'hex'), 1, 40) || '@users.rold-three.vercel.app';
begin
  if not exists (select 1 from rold_secret where key = p_key) then raise exception 'Wrong admin key'; end if;
  if lower(trim(p_name)) = 'owner' then raise exception 'This account cannot be recovered'; end if;
  if char_length(p_password) < 8 then raise exception 'Use 8 or more characters'; end if;
  update auth.users set encrypted_password = crypt(p_password, gen_salt('bf')) where email = login;
  if not found then raise exception 'No account with that name'; end if;
end $$;
grant execute on function public.admin_reset_password(text, text, text) to anon, authenticated;
