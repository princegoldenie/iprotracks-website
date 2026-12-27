create or replace function private.is_authorized_grader_of_learner(target_learner_id uuid)
returns boolean
language sql
security definer
stable
set search_path to ''
as $function$
 select exists(
  select 1 from public.enrollments e join public.grader_authorizations ga on ga.course_id=e.course_id
  where e.user_id=target_learner_id and ga.user_id=(select auth.uid()) and ga.status='active' and ga.revoked_at is null
 );
$function$;
revoke execute on function private.is_authorized_grader_of_learner(uuid) from public,anon;
grant execute on function private.is_authorized_grader_of_learner(uuid) to authenticated;
drop policy if exists profiles_select_authorized_grader_course_learners on public.profiles;
create policy profiles_select_authorized_grader_course_learners on public.profiles for select to authenticated
using (private.is_authorized_grader_of_learner(profiles.id));
