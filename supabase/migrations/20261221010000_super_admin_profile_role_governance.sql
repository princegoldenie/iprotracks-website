-- Super-admin role governance for existing profiles, with self-demotion protection.
alter table public.profiles
  add constraint profiles_role_allowed_check
  check (role in ('student','instructor','academic_admin','admin','super_admin'));

drop policy if exists profiles_update_own_name on public.profiles;
create policy profiles_update_own_or_super_admin on public.profiles
for update to authenticated
using (
  id = (select auth.uid())
  or private.current_profile_role() = 'super_admin'
)
with check (
  (id = (select auth.uid()) and role = private.current_profile_role())
  or private.current_profile_role() = 'super_admin'
);

create or replace function private.prevent_super_admin_self_demote()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if old.id = (select auth.uid())
    and old.role = 'super_admin'
    and new.role <> 'super_admin' then
    raise exception 'A super administrator cannot demote their own account';
  end if;
  return new;
end;
$function$;
revoke all on function private.prevent_super_admin_self_demote() from public, anon, authenticated;

drop trigger if exists prevent_super_admin_self_demote_trigger on public.profiles;
create trigger prevent_super_admin_self_demote_trigger
before update of role on public.profiles
for each row execute function private.prevent_super_admin_self_demote();