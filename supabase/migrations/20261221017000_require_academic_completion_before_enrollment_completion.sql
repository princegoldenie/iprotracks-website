-- Keep lesson progress separate from academic completion.
-- An enrolment is completed only when every published lesson is done,
-- a published course-level final project exists, and every published
-- assessment has at least one passed attempt.

create or replace function public.update_course_progress(target_course_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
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
        and a.status = 'published'
        and a.module_id is null
        and a.assessment_type = 'project'
    )
    and not exists (
      select 1
      from public.assessments a
      where a.course_id = target_course_id
        and a.status = 'published'
        and not exists (
          select 1
          from public.assessment_attempts at
          where at.assessment_id = a.id
            and at.user_id = actor_id
            and at.status = 'passed'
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
$function$;

revoke all on function public.update_course_progress(uuid) from public, anon;
grant execute on function public.update_course_progress(uuid) to authenticated;

-- Re-evaluate enrolment completion whenever an assessment attempt is
-- submitted, automatically scored, or manually graded.
create or replace function public.refresh_enrollment_after_assessment_attempt()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  target_course_id uuid;
begin
  select a.course_id
    into target_course_id
    from public.assessments a
    where a.id = new.assessment_id;

  if target_course_id is not null then
    perform public.update_course_progress(target_course_id);
  end if;

  return new;
end;
$function$;

revoke all on function public.refresh_enrollment_after_assessment_attempt() from public, anon;

drop trigger if exists refresh_enrollment_after_assessment_attempt
  on public.assessment_attempts;

create trigger refresh_enrollment_after_assessment_attempt
after insert or update of status
on public.assessment_attempts
for each row
execute function public.refresh_enrollment_after_assessment_attempt();
