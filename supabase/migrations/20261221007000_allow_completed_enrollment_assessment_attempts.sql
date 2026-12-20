-- Submit assessment attempts through a verified RPC. Learners cannot choose attempt numbers or submit grades directly.
drop policy if exists assessment_attempts_insert_enrolled_learner on public.assessment_attempts;

create or replace function public.submit_assessment_attempt(target_assessment_id uuid, attempt_answers jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  actor_id uuid := (select auth.uid());
  assessment_row record;
  question_count integer;
  answer_count integer;
  next_attempt integer;
  attempt_id uuid;
  has_short_answer boolean;
  total_points numeric;
  earned_points numeric;
  computed_score numeric(5,2);
  computed_status text;
begin
  if actor_id is null then
    raise exception 'Not authenticated';
  end if;

  if jsonb_typeof(attempt_answers) <> 'object' then
    raise exception 'Answers must be submitted as a JSON object';
  end if;

  select a.id, a.course_id, a.assessment_type, a.attempts_allowed, a.passing_score, a.status, c.status as course_status
    into assessment_row
    from public.assessments a
    join public.courses c on c.id = a.course_id
    where a.id = target_assessment_id
    for update of a;

  if not found or assessment_row.status <> 'published' or assessment_row.course_status <> 'published' then
    raise exception 'This assessment is not published';
  end if;

  if not exists (
    select 1 from public.enrollments e
    where e.user_id = actor_id and e.course_id = assessment_row.course_id and e.status in ('active','completed')
  ) then
    raise exception 'An active course enrollment is required';
  end if;

  select count(*)::integer into question_count
    from public.assessment_questions q where q.assessment_id = target_assessment_id;
  select count(*)::integer into answer_count from jsonb_object_keys(attempt_answers);

  if question_count = 0 or answer_count <> question_count then
    raise exception 'Please submit an answer for every question';
  end if;

  if exists (
    select 1 from jsonb_object_keys(attempt_answers) as submitted(key)
    where not exists (
      select 1 from public.assessment_questions q
      where q.id::text = submitted.key and q.assessment_id = target_assessment_id
    )
  ) then
    raise exception 'Answers include a question that does not belong to this assessment';
  end if;

  select count(*)::integer + 1 into next_attempt
    from public.assessment_attempts at
    where at.assessment_id = target_assessment_id and at.user_id = actor_id;

  if next_attempt > assessment_row.attempts_allowed then
    raise exception 'You have reached the maximum number of attempts';
  end if;

  select exists(select 1 from public.assessment_questions q
    where q.assessment_id=target_assessment_id and q.question_type='short_answer')
    into has_short_answer;

  if assessment_row.assessment_type='quiz' and not has_short_answer then
    select coalesce(sum(q.points),0)::numeric into total_points
      from public.assessment_questions q where q.assessment_id=target_assessment_id;
    select coalesce(sum(q.points) filter (
      where lower(trim(coalesce(attempt_answers->>q.id::text,''))) = lower(trim(coalesce(k.correct_answer,'')))
    ),0)::numeric into earned_points
      from public.assessment_questions q
      join public.assessment_answer_keys k on k.question_id=q.id
      where q.assessment_id=target_assessment_id and q.question_type='multiple_choice';

    if total_points <= 0 then
      raise exception 'This quiz has no scorable questions';
    end if;

    computed_score := round((earned_points * 100 / total_points),2);
    computed_status := case when computed_score >= assessment_row.passing_score then 'passed' else 'failed' end;
  else
    computed_score := null;
    computed_status := 'submitted';
  end if;

  insert into public.assessment_attempts(assessment_id,user_id,attempt_number,answers,score,status)
    values(target_assessment_id,actor_id,next_attempt,attempt_answers,computed_score,computed_status)
    returning id into attempt_id;

  return attempt_id;
end;
$function$;

revoke all on function public.submit_assessment_attempt(uuid,jsonb) from public, anon;
grant execute on function public.submit_assessment_attempt(uuid,jsonb) to authenticated;