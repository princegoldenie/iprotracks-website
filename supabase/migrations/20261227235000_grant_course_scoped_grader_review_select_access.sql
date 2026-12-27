drop policy if exists assessments_select_authorized_grader on public.assessments;
create policy assessments_select_authorized_grader on public.assessments for select to authenticated
using (
 exists(select 1 from public.grader_authorizations ga where ga.course_id=assessments.course_id and ga.user_id=(select auth.uid()) and ga.status='active' and ga.revoked_at is null)
);
drop policy if exists assessment_questions_select_authorized_grader on public.assessment_questions;
create policy assessment_questions_select_authorized_grader on public.assessment_questions for select to authenticated
using (
 exists(
  select 1 from public.assessments a join public.grader_authorizations ga on ga.course_id=a.course_id
  where a.id=assessment_questions.assessment_id and ga.user_id=(select auth.uid()) and ga.status='active' and ga.revoked_at is null
 )
);
drop policy if exists assessment_answer_keys_select_authorized_grader on public.assessment_answer_keys;
create policy assessment_answer_keys_select_authorized_grader on public.assessment_answer_keys for select to authenticated
using (
 exists(
  select 1 from public.assessment_questions q join public.assessments a on a.id=q.assessment_id
  join public.grader_authorizations ga on ga.course_id=a.course_id
  where q.id=assessment_answer_keys.question_id and ga.user_id=(select auth.uid()) and ga.status='active' and ga.revoked_at is null
 )
);
drop policy if exists assessment_attempts_select_authorized_grader on public.assessment_attempts;
create policy assessment_attempts_select_authorized_grader on public.assessment_attempts for select to authenticated
using (
 exists(
  select 1 from public.assessments a join public.grader_authorizations ga on ga.course_id=a.course_id
  where a.id=assessment_attempts.assessment_id and ga.user_id=(select auth.uid()) and ga.status='active' and ga.revoked_at is null
 )
);
drop policy if exists profiles_select_authorized_grader_course_learners on public.profiles;
create policy profiles_select_authorized_grader_course_learners on public.profiles for select to authenticated
using (
 exists(
  select 1 from public.enrollments e join public.grader_authorizations ga on ga.course_id=e.course_id
  where e.user_id=profiles.id and ga.user_id=(select auth.uid()) and ga.status='active' and ga.revoked_at is null
 )
);
