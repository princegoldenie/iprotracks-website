-- Harden the grading RPC against users without a profile row.
-- Instructional Designers remain author-only; only instructors owning the course
-- and academic administrators may grade submitted attempts.
create or replace function public.grade_assessment_attempt(
  target_attempt_id uuid,
  grade_score numeric,
  grade_feedback text
)
returns text
language plpgsql
security definer
set search_path = ''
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

  select p.role into actor_role
  from public.profiles p
  where p.id = actor_id;

  select at.id, at.assessment_id, at.status, a.assessment_type,
         a.passing_score, c.instructor_id
    into attempt_row
    from public.assessment_attempts at
    join public.assessments a on a.id = at.assessment_id
    join public.courses c on c.id = a.course_id
    where at.id = target_attempt_id
    for update of at;

  if not found or attempt_row.status <> 'submitted' then
    raise exception 'Only submitted attempts can be graded';
  end if;

  -- Explicitly reject a missing profile/role; SQL NULL must never bypass this gate.
  if actor_role is null or not (
    actor_role in ('academic_admin','admin','super_admin')
    or (actor_role = 'instructor' and attempt_row.instructor_id = actor_id)
  ) then
    raise exception 'You do not have grading permission for this attempt';
  end if;

  select exists (
    select 1 from public.assessment_questions q
    where q.assessment_id = attempt_row.assessment_id
      and q.question_type = 'short_answer'
  ) into has_short_answer;

  if attempt_row.assessment_type = 'quiz' and not has_short_answer then
    raise exception 'This quiz is automatically scored and cannot be manually graded';
  end if;

  result_status := case
    when grade_score >= attempt_row.passing_score then 'passed'
    else 'failed'
  end;

  update public.assessment_attempts
    set score = round(grade_score, 2),
        status = result_status,
        feedback = nullif(trim(coalesce(grade_feedback,'')), ''),
        graded_by = actor_id,
        graded_at = now()
    where id = target_attempt_id;

  return result_status;
end;
$function$;

revoke all on function public.grade_assessment_attempt(uuid,numeric,text)
  from public, anon;
grant execute on function public.grade_assessment_attempt(uuid,numeric,text)
  to authenticated;
