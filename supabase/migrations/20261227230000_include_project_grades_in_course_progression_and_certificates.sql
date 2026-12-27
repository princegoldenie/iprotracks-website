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
        and not exists(select 1 from public.assessment_attempts pat where pat.assessment_id=pa.id and pat.user_id=actor_id and pat.status='passed') and not exists(select 1 from public.project_submissions psp where psp.assessment_id=pa.id and psp.user_id=actor_id and psp.status='accepted' and psp.final_score>=pa.passing_score)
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
        and not exists(select 1 from public.assessment_attempts mat where mat.assessment_id=ma.id and mat.user_id=actor_id and mat.status='passed') and not exists(select 1 from public.project_submissions psm where psm.assessment_id=ma.id and psm.user_id=actor_id and psm.status='accepted' and psm.final_score>=ma.passing_score)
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

CREATE OR REPLACE FUNCTION private.can_submit_project_assessment(target_user_id uuid, target_assessment_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 actor_id uuid := (select auth.uid());
 assessment_row record;
 current_module_index integer;
 prior_module_ids uuid[];
 required_count integer;
 completed_count integer;
 submission_count integer;
begin
 if actor_id is null or actor_id is distinct from target_user_id then return false; end if;
 select a.id,a.course_id,a.module_id,a.attempts_allowed,a.passing_score,a.status,c.status as course_status
 into assessment_row
 from public.assessments a join public.courses c on c.id=a.course_id
 where a.id=target_assessment_id and a.assessment_type='project'
   and a.status in ('approved','published') and c.status='published';
 if not found then return false; end if;
 if not exists(select 1 from public.enrollments e where e.user_id=actor_id and e.course_id=assessment_row.course_id and e.status in ('active','completed')) then return false; end if;
 select count(*)::integer into submission_count from public.project_submissions ps where ps.assessment_id=target_assessment_id and ps.user_id=actor_id;
 if submission_count>=assessment_row.attempts_allowed then return false; end if;
 if exists(select 1 from public.project_submissions ps where ps.assessment_id=target_assessment_id and ps.user_id=actor_id and ps.status in ('submitted','ai_reviewed','pending_review','accepted')) then return false; end if;
 if assessment_row.module_id is not null then
  select cm.order_number into current_module_index from public.course_modules cm where cm.id=assessment_row.module_id and cm.course_id=assessment_row.course_id;
  if current_module_index is null then return false; end if;
  select coalesce(array_agg(cm.id order by cm.order_number),array[]::uuid[]) into prior_module_ids
   from public.course_modules cm where cm.course_id=assessment_row.course_id and cm.order_number<current_module_index;
  select count(*)::integer into required_count from public.lessons l where l.course_id=assessment_row.course_id and l.module_id=assessment_row.module_id and l.status in ('approved','published');
  select count(distinct lp.lesson_id)::integer into completed_count from public.lesson_progress lp join public.lessons l on l.id=lp.lesson_id
   where lp.user_id=actor_id and lp.completed=true and l.course_id=assessment_row.course_id and l.module_id=assessment_row.module_id and l.status in ('approved','published');
  if required_count=0 or completed_count<required_count then return false; end if;
  select count(*)::integer into required_count from public.lessons l where l.course_id=assessment_row.course_id and l.module_id=any(prior_module_ids) and l.status in ('approved','published');
  select count(distinct lp.lesson_id)::integer into completed_count from public.lesson_progress lp join public.lessons l on l.id=lp.lesson_id
   where lp.user_id=actor_id and lp.completed=true and l.course_id=assessment_row.course_id and l.module_id=any(prior_module_ids) and l.status in ('approved','published');
  if completed_count<required_count then return false; end if;
  if exists(select 1 from public.assessments pa where pa.course_id=assessment_row.course_id and pa.module_id=any(prior_module_ids) and pa.status in ('approved','published')
   and not exists(select 1 from public.assessment_attempts pat where pat.assessment_id=pa.id and pat.user_id=actor_id and pat.status='passed') and not exists(select 1 from public.project_submissions psp where psp.assessment_id=pa.id and psp.user_id=actor_id and psp.status='accepted' and psp.final_score>=pa.passing_score)) then return false; end if;
 else
  select count(*)::integer into required_count from public.lessons l where l.course_id=assessment_row.course_id and l.status in ('approved','published');
  select count(distinct lp.lesson_id)::integer into completed_count from public.lesson_progress lp join public.lessons l on l.id=lp.lesson_id
   where lp.user_id=actor_id and lp.completed=true and l.course_id=assessment_row.course_id and l.status in ('approved','published');
  if required_count=0 or completed_count<required_count then return false; end if;
  if exists(select 1 from public.assessments ma where ma.course_id=assessment_row.course_id and ma.module_id is not null and ma.status in ('approved','published')
   and not exists(select 1 from public.assessment_attempts mat where mat.assessment_id=ma.id and mat.user_id=actor_id and mat.status='passed') and not exists(select 1 from public.project_submissions psm where psm.assessment_id=ma.id and psm.user_id=actor_id and psm.status='accepted' and psm.final_score>=ma.passing_score)) then return false; end if;
 end if;
 return true;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.update_course_progress(target_course_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor_id uuid := (select auth.uid());
  enrollment_row record;
  total_lessons integer;
  completed_lessons integer;
  computed_progress integer;
  academic_requirements_met boolean;
begin
  if actor_id is null then
    raise exception 'Not authenticated';
  end if;

  select e.id, e.status
    into enrollment_row
    from public.enrollments e
    where e.user_id = actor_id
      and e.course_id = target_course_id
      and e.status in ('active', 'completed')
    for update;

  if not found then
    raise exception 'An active enrollment is required to update progress';
  end if;

  select count(*)::integer
    into total_lessons
    from public.lessons l
    where l.course_id = target_course_id
      and l.status in ('approved', 'published');

  select count(*)::integer
    into completed_lessons
    from public.lesson_progress lp
    join public.lessons l on l.id = lp.lesson_id
    where lp.user_id = actor_id
      and l.course_id = target_course_id
      and l.status in ('approved', 'published')
      and lp.completed = true;

  if total_lessons = 0 then
    computed_progress := 0;
  else
    computed_progress := floor((completed_lessons::numeric * 100) / total_lessons)::integer;
  end if;

  academic_requirements_met :=
    exists (
      select 1
      from public.assessments a
      where a.course_id = target_course_id
        and a.status in ('approved', 'published')
        and a.module_id is null
        and a.assessment_type = 'project'
    )
    and not exists (
      select 1
      from public.assessments a
      where a.course_id = target_course_id
        and a.status in ('approved', 'published')
        and not exists (
          select 1
          from public.assessment_attempts at
          where at.assessment_id = a.id
            and at.user_id = actor_id
            and at.status = 'passed'
            and not exists (
              select 1 from public.project_submissions ps
              where ps.assessment_id = a.id and ps.user_id = actor_id
                and ps.status = 'accepted' and ps.final_score >= a.passing_score
            )
        )
    );

  update public.enrollments
    set progress = computed_progress,
        status = case
          when total_lessons > 0
            and completed_lessons = total_lessons
            and academic_requirements_met
          then 'completed'
          else 'active'
        end,
        updated_at = now()
    where id = enrollment_row.id;

  return computed_progress;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.issue_course_certificate(target_course_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor_id uuid := (select auth.uid());
  enrollment_row record;
  course_row record;
  holder text;
  lesson_total integer;
  lesson_done integer;
  cert_id uuid;
  cert_code text;
begin
  if actor_id is null then raise exception 'Not authenticated'; end if;

  select e.id,e.status,e.progress into enrollment_row
    from public.enrollments e
    where e.user_id=actor_id and e.course_id=target_course_id
    for update;
  if not found or enrollment_row.status not in ('active','completed') then
    raise exception 'A valid enrollment is required to request a certificate';
  end if;

  select c.id,c.title,c.status into course_row
    from public.courses c where c.id=target_course_id;
  if not found or course_row.status<>'published' then
    raise exception 'The course must be published';
  end if;

  select count(*)::integer into lesson_total
    from public.lessons l
    where l.course_id=target_course_id and l.status in ('approved','published');
  select count(*)::integer into lesson_done
    from public.lesson_progress lp
    join public.lessons l on l.id=lp.lesson_id
    where lp.user_id=actor_id and l.course_id=target_course_id
      and l.status in ('approved','published') and lp.completed=true;

  if lesson_total=0 or lesson_done<>lesson_total or enrollment_row.progress<100 then
    raise exception 'Complete every published lesson before requesting a certificate';
  end if;

  if not exists (
    select 1 from public.assessments a
    where a.course_id=target_course_id
      and a.status in ('approved','published')
      and a.module_id is null
      and a.assessment_type='project'
  ) then
    raise exception 'A published final course project assessment is required before requesting a certificate';
  end if;

  if exists (
    select 1 from public.assessments a
    where a.course_id=target_course_id and a.status in ('approved','published')
      and not exists (
        select 1 from public.assessment_attempts at
        where at.assessment_id=a.id and at.user_id=actor_id and at.status='passed'
        and not exists (
          select 1 from public.project_submissions ps
          where ps.assessment_id=a.id and ps.user_id=actor_id
            and ps.status='accepted' and ps.final_score>=a.passing_score
        )
      )
  ) then
    raise exception 'Pass every published course assessment before requesting a certificate';
  end if;

  select p.full_name into holder from public.profiles p where p.id=actor_id;
  holder:=coalesce(nullif(trim(holder),''),'IPPN Learner');

  select cc.id into cert_id
    from public.course_certificates cc
    where cc.enrollment_id=enrollment_row.id and cc.status='issued';
  if cert_id is not null then return cert_id; end if;

  if exists (
    select 1 from public.course_certificates cc
    where cc.enrollment_id=enrollment_row.id and cc.status='revoked'
  ) then
    raise exception 'This course certificate has been revoked; contact academic administration';
  end if;

  cert_code:='IPPN-'||to_char(now(),'YYYY')||'-'||
    upper(substr(replace(gen_random_uuid()::text,'-',''),1,16));
  insert into public.course_certificates(
    enrollment_id,user_id,course_id,certificate_code,holder_name,course_title,issued_by,status,metadata
  )
  values(
    enrollment_row.id,actor_id,target_course_id,cert_code,holder,course_row.title,null,'issued',
    jsonb_build_object(
      'completion_progress',100,
      'completed_lessons',lesson_total,
      'course_category',(select c.category from public.courses c where c.id=target_course_id)
    )
  )
  returning id into cert_id;
  return cert_id;
end;
$function$
;

create or replace function private.sync_project_grade_completion()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
 course_id_value uuid;
 total_lessons integer;
 completed_lessons integer;
 academic_requirements_met boolean;
 computed_progress integer;
begin
 if new.status not in ('accepted','returned') then return new; end if;
 select a.course_id into course_id_value from public.assessments a where a.id=new.assessment_id;
 if course_id_value is null then return new; end if;
 select count(*)::integer into total_lessons from public.lessons l where l.course_id=course_id_value and l.status in ('approved','published');
 select count(distinct lp.lesson_id)::integer into completed_lessons from public.lesson_progress lp join public.lessons l on l.id=lp.lesson_id
  where lp.user_id=new.user_id and l.course_id=course_id_value and l.status in ('approved','published') and lp.completed=true;
 computed_progress:=case when total_lessons=0 then 0 else floor((completed_lessons::numeric*100)/total_lessons)::integer end;
 academic_requirements_met:=
  exists(select 1 from public.assessments fa where fa.course_id=course_id_value and fa.status in ('approved','published') and fa.module_id is null and fa.assessment_type='project')
  and not exists(
   select 1 from public.assessments a where a.course_id=course_id_value and a.status in ('approved','published')
    and not exists(select 1 from public.assessment_attempts at where at.assessment_id=a.id and at.user_id=new.user_id and at.status='passed')
    and not exists(select 1 from public.project_submissions ps where ps.assessment_id=a.id and ps.user_id=new.user_id and ps.status='accepted' and ps.final_score>=a.passing_score)
  );
 update public.enrollments e set progress=computed_progress,
  status=case when total_lessons>0 and completed_lessons=total_lessons and academic_requirements_met then 'completed' else 'active' end,
  updated_at=now()
 where e.user_id=new.user_id and e.course_id=course_id_value and e.status in ('active','completed');
 return new;
end;
$function$;
drop trigger if exists sync_project_grade_completion_trigger on public.project_submissions;
create trigger sync_project_grade_completion_trigger after update of status,final_score on public.project_submissions
for each row execute function private.sync_project_grade_completion();
