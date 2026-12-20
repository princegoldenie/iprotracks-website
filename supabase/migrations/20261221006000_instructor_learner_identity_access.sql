-- Let instructors see basic learner identity only for learners enrolled in their own course.
create or replace function private.is_instructor_of_user_course(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select private.current_profile_role() = 'instructor' and exists (
    select 1 from public.enrollments e
    join public.courses c on c.id=e.course_id
    where e.user_id=target_user_id
      and c.instructor_id=(select auth.uid())
      and e.status in ('active','completed')
  )
$function$;
revoke all on function private.is_instructor_of_user_course(uuid) from public, anon;
grant execute on function private.is_instructor_of_user_course(uuid) to authenticated;

drop policy if exists profiles_select_own_or_staff on public.profiles;
create policy profiles_select_own_or_staff on public.profiles
for select to authenticated
using (
  id = (select auth.uid())
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
  or private.is_instructor_of_user_course(id)
);