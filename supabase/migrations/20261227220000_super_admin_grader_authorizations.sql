-- iProTracks: Super Admin-controlled course-specific grader authorization.
-- This migration mirrors the live migration applied to Supabase project skukdktksiexhoutxkhh.

create table if not exists public.grader_authorizations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'revoked')),
  approved_by uuid not null references public.profiles(id),
  approved_at timestamptz not null default now(),
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint grader_authorizations_user_course_unique unique (user_id, course_id),
  constraint grader_authorizations_status_revocation_check
    check ((status = 'active' and revoked_at is null) or (status = 'revoked' and revoked_at is not null))
);

alter table public.grader_authorizations enable row level security;

revoke all on public.grader_authorizations from anon;
grant select, insert, update, delete on public.grader_authorizations to authenticated;

drop policy if exists grader_authorizations_select_superadmin_or_self on public.grader_authorizations;
create policy grader_authorizations_select_superadmin_or_self
  on public.grader_authorizations for select to authenticated
  using (private.current_profile_role() = 'super_admin' or user_id = (select auth.uid()));

drop policy if exists grader_authorizations_insert_superadmin_only on public.grader_authorizations;
create policy grader_authorizations_insert_superadmin_only
  on public.grader_authorizations for insert to authenticated
  with check (private.current_profile_role() = 'super_admin' and approved_by = (select auth.uid()));

drop policy if exists grader_authorizations_update_superadmin_only on public.grader_authorizations;
create policy grader_authorizations_update_superadmin_only
  on public.grader_authorizations for update to authenticated
  using (private.current_profile_role() = 'super_admin')
  with check (private.current_profile_role() = 'super_admin' and approved_by = (select auth.uid()));

drop policy if exists grader_authorizations_delete_superadmin_only on public.grader_authorizations;
create policy grader_authorizations_delete_superadmin_only
  on public.grader_authorizations for delete to authenticated
  using (private.current_profile_role() = 'super_admin');

create or replace function public.grade_assessment_attempt(
  target_attempt_id uuid,
  grade_score numeric,
  grade_feedback text
)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
declare
  actor_id uuid := (select auth.uid());
  actor_role text;
  attempt_row record;
  result_status text;
  has_short_answer boolean;
begin
  if actor_id is null then
    raise exception 'Not authenticated';
  end if;
  if grade_score is null or grade_score < 0 or grade_score > 100 then
    raise exception 'Score must be between 0 and 100';
  end if;
  if length(coalesce(grade_feedback,'')) > 5000 then
    raise exception 'Feedback must be 5,000 characters or less';
  end if;

  select p.role into actor_role from public.profiles p where p.id=actor_id;

  select at.id, at.assessment_id, at.status, a.assessment_type, a.passing_score, c.instructor_id, c.id as course_id
    into attempt_row
    from public.assessment_attempts at
    join public.assessments a on a.id=at.assessment_id
    join public.courses c on c.id=a.course_id
    where at.id=target_attempt_id
    for update of at;

  if not found or attempt_row.status <> 'submitted' then
    raise exception 'Only submitted attempts can be graded';
  end if;

  if actor_role is distinct from 'super_admin'
    and not exists (
      select 1 from public.grader_authorizations ga
      where ga.user_id=actor_id
        and ga.course_id=attempt_row.course_id
        and ga.status='active'
        and ga.revoked_at is null
    ) then
    raise exception 'Grading access has not been approved by IPPN Super Admin for this course';
  end if;

  select exists (
    select 1 from public.assessment_questions q
    where q.assessment_id=attempt_row.assessment_id and q.question_type='short_answer'
  ) into has_short_answer;

  if attempt_row.assessment_type='quiz' and not has_short_answer then
    raise exception 'This quiz is automatically scored and cannot be manually graded';
  end if;

  result_status := case when grade_score >= attempt_row.passing_score then 'passed' else 'failed' end;

  update public.assessment_attempts
    set score=round(grade_score,2),
        status=result_status,
        feedback=nullif(trim(coalesce(grade_feedback,'')),''),
        graded_by=actor_id,
        graded_at=now()
    where id=target_attempt_id;

  return result_status;
end;
$function$;

revoke all on function public.grade_assessment_attempt(uuid, numeric, text) from public;
grant execute on function public.grade_assessment_attempt(uuid, numeric, text) to authenticated;
