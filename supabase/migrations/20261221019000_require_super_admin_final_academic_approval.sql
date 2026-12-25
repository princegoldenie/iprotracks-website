-- IPPN governance: only the IPPN Super Admin may give final course/assessment approval or publish/unpublish academic content.
-- Academic reviewers may still inspect work and return it for revision. Instructors retain their own draft-authoring workflow.

create or replace function public.enforce_super_admin_final_academic_approval()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  actor_role text;
begin
  if new.status is distinct from old.status
     and new.status in ('approved', 'published') then
    select private.current_profile_role() into actor_role;
    if actor_role is distinct from 'super_admin' then
      raise exception 'Only the IPPN Super Admin can give final academic approval or publish content.'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_super_admin_final_academic_approval() from public, anon, authenticated;

drop trigger if exists courses_super_admin_final_approval on public.courses;
create trigger courses_super_admin_final_approval
before update of status on public.courses
for each row
execute function public.enforce_super_admin_final_academic_approval();

drop trigger if exists assessments_super_admin_final_approval on public.assessments;
create trigger assessments_super_admin_final_approval
before update of status on public.assessments
for each row
execute function public.enforce_super_admin_final_academic_approval();
