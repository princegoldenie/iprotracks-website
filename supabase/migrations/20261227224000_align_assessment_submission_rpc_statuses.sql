CREATE OR REPLACE FUNCTION public.submit_assessment_attempt(target_assessment_id uuid, attempt_answers jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  current_module_index integer;
  prior_module_ids uuid[];
  prerequisite_count integer;
  completed_count integer;
begin
  if actor_id is null then raise exception 'Not authenticated'; end if;
  if jsonb_typeof(attempt_answers) <> 'object' then raise exception 'Answers must be submitted as a JSON object'; end if;

  select a.id,a.course_id,a.module_id,a.assessment_type,a.attempts_allowed,a.passing_score,a.status,c.status as course_status
    into assessment_row
    from public.assessments a join public.courses c on c.id=a.course_id
    where a.id=target_assessment_id for update of a;

  if not found or assessment_row.status not in ('approved','published') or assessment_row.course_status<>'published' then
    raise exception 'This assessment is not published';
  end if;

  if not exists(select 1 from public.enrollments e where e.user_id=actor_id and e.course_id=assessment_row.course_id and e.status in ('active','completed')) then
    raise exception 'An active or completed course enrollment is required';
  end if;

  -- Module assessment: require all available lessons in this module to be completed,
  -- and require all lessons and published assessments in preceding modules.
  if assessment_row.module_id is not null then
    select cm.order_number into current_module_index
      from public.course_modules cm
      where cm.id=assessment_row.module_id and cm.course_id=assessment_row.course_id;
    if current_module_index is null then raise exception 'Assessment module sequence could not be verified'; end if;

    select coalesce(array_agg(cm.id order by cm.order_number),array[]::uuid[])
      into prior_module_ids
      from public.course_modules cm
      where cm.course_id=assessment_row.course_id and cm.order_number<current_module_index;

    select count(*)::integer into prerequisite_count
      from public.lessons l
      where l.course_id=assessment_row.course_id and l.module_id=assessment_row.module_id
        and l.status in ('approved','published');
    select count(distinct lp.lesson_id)::integer into completed_count
      from public.lesson_progress lp join public.lessons l on l.id=lp.lesson_id
      where lp.user_id=actor_id and lp.completed=true and l.course_id=assessment_row.course_id
        and l.module_id=assessment_row.module_id and l.status in ('approved','published');
    if prerequisite_count=0 or completed_count<prerequisite_count then
      raise exception 'Complete every published lesson in this module before taking its assessment';
    end if;

    select count(*)::integer into prerequisite_count
      from public.lessons l
      where l.course_id=assessment_row.course_id and l.module_id=any(prior_module_ids)
        and l.status in ('approved','published');
    select count(distinct lp.lesson_id)::integer into completed_count
      from public.lesson_progress lp join public.lessons l on l.id=lp.lesson_id
      where lp.user_id=actor_id and lp.completed=true and l.course_id=assessment_row.course_id
        and l.module_id=any(prior_module_ids) and l.status in ('approved','published');
    if completed_count<prerequisite_count then
      raise exception 'Complete all published lessons in earlier modules first';
    end if;

    if exists(
      select 1 from public.assessments pa
      where pa.course_id=assessment_row.course_id and pa.module_id=any(prior_module_ids) and pa.status in ('approved','published')
        and not exists(select 1 from public.assessment_attempts pat where pat.assessment_id=pa.id and pat.user_id=actor_id and pat.status='passed')
    ) then
      raise exception 'Pass every published assessment in earlier modules first';
    end if;
  else
    -- Final assessment: all published course lessons and all published module assessments must be completed/passed.
    select count(*)::integer into prerequisite_count
      from public.lessons l where l.course_id=assessment_row.course_id and l.status in ('approved','published');
    select count(distinct lp.lesson_id)::integer into completed_count
      from public.lesson_progress lp join public.lessons l on l.id=lp.lesson_id
      where lp.user_id=actor_id and lp.completed=true and l.course_id=assessment_row.course_id and l.status in ('approved','published');
    if prerequisite_count=0 or completed_count<prerequisite_count then
      raise exception 'Complete all published course lessons before taking the final assessment';
    end if;
    if exists(
      select 1 from public.assessments ma
      where ma.course_id=assessment_row.course_id and ma.module_id is not null and ma.status in ('approved','published')
        and not exists(select 1 from public.assessment_attempts mat where mat.assessment_id=ma.id and mat.user_id=actor_id and mat.status='passed')
    ) then
      raise exception 'Pass every published module assessment before taking the final assessment';
    end if;
  end if;

  select count(*)::integer into question_count from public.assessment_questions q where q.assessment_id=target_assessment_id;
  select count(*)::integer into answer_count from jsonb_object_keys(attempt_answers);
  if question_count=0 or answer_count<>question_count then raise exception 'Please submit an answer for every question'; end if;
  if exists(select 1 from jsonb_object_keys(attempt_answers) as submitted(key) where not exists(
    select 1 from public.assessment_questions q where q.id::text=submitted.key and q.assessment_id=target_assessment_id
  )) then raise exception 'Answers include a question that does not belong to this assessment'; end if;

  select count(*)::integer+1 into next_attempt from public.assessment_attempts at where at.assessment_id=target_assessment_id and at.user_id=actor_id;
  if next_attempt>assessment_row.attempts_allowed then raise exception 'You have reached the maximum number of attempts'; end if;

  select exists(select 1 from public.assessment_questions q where q.assessment_id=target_assessment_id and q.question_type='short_answer') into has_short_answer;
  if assessment_row.assessment_type='quiz' and not has_short_answer then
    select coalesce(sum(q.points),0)::numeric into total_points from public.assessment_questions q where q.assessment_id=target_assessment_id;
    select coalesce(sum(q.points) filter(where lower(trim(coalesce(attempt_answers->>q.id::text,'')))=lower(trim(coalesce(k.correct_answer,'')))),0)::numeric
      into earned_points from public.assessment_questions q join public.assessment_answer_keys k on k.question_id=q.id
      where q.assessment_id=target_assessment_id and q.question_type='multiple_choice';
    if total_points<=0 then raise exception 'This quiz has no scorable questions'; end if;
    computed_score:=round((earned_points*100/total_points),2);
    computed_status:=case when computed_score>=assessment_row.passing_score then 'passed' else 'failed' end;
  else
    computed_score:=null;computed_status:='submitted';
  end if;

  insert into public.assessment_attempts(assessment_id,user_id,attempt_number,answers,score,status)
    values(target_assessment_id,actor_id,next_attempt,attempt_answers,computed_score,computed_status) returning id into attempt_id;
  return attempt_id;
end;
$function$
;
