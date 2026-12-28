-- Staff access management: audit trail and explicit activation state.
alter table public.profiles
  add column if not exists access_active boolean not null default true;

create index if not exists profiles_access_active_role_idx
  on public.profiles(role, access_active);

create table if not exists public.staff_access_audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references auth.users(id) on delete restrict,
  target_id uuid references auth.users(id) on delete set null,
  target_email text not null,
  action text not null check (action in ('invite','activate','deactivate','change_role')),
  old_role text,
  new_role text,
  created_at timestamptz not null default now()
);

create index if not exists staff_access_audit_created_at_idx
  on public.staff_access_audit(created_at desc);
create index if not exists staff_access_audit_target_id_idx
  on public.staff_access_audit(target_id);

alter table public.staff_access_audit enable row level security;
revoke all on public.staff_access_audit from anon, authenticated;
grant select on public.staff_access_audit to authenticated;

drop policy if exists staff_access_audit_super_admin_read on public.staff_access_audit;
create policy staff_access_audit_super_admin_read on public.staff_access_audit
for select to authenticated
using (private.current_profile_role() = 'super_admin');
