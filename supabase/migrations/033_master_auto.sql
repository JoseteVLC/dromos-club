-- Master automático por fecha de nacimiento (40+). Sin fecha, vale la casilla del perfil.
create or replace function public.master_by_birth() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.birth_date is not null then
    new.is_master := new.birth_date <= (current_date - interval '40 years')::date;
  end if;
  return new;
end $$;
drop trigger if exists profiles_master on public.profiles;
create trigger profiles_master before insert or update of birth_date, is_master on public.profiles
  for each row execute function public.master_by_birth();

-- Lo llama el cron diario: quien cumple 40 pasa a master
create or replace function public.refresh_masters() returns integer language sql security definer set search_path = '' as $$
  with u as (
    update public.profiles set is_master = (birth_date <= (current_date - interval '40 years')::date)
     where birth_date is not null and is_master is distinct from (birth_date <= (current_date - interval '40 years')::date)
    returning 1)
  select count(*)::int from u;
$$;
revoke all on function public.refresh_masters() from public, anon, authenticated;
select public.refresh_masters();
