-- Require a published course-level project assessment before certificate issuance.
-- The existing eligibility checks still require every published lesson and assessment to be passed.
create or replace function public.issue_course_certificate(target_course_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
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
      and a.status='published'
      and a.module_id is null
      and a.assessment_type='project'
  ) then
    raise exception 'A published final course project assessment is required before requesting a certificate';
  end if;

  if exists (
    select 1 from public.assessments a
    where a.course_id=target_course_id and a.status='published'
      and not exists (
        select 1 from public.assessment_attempts at
        where at.assessment_id=a.id and at.user_id=actor_id and at.status='passed'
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
$function$;

revoke all on function public.issue_course_certificate(uuid) from public,anon;
grant execute on function public.issue_course_certificate(uuid) to authenticated;
