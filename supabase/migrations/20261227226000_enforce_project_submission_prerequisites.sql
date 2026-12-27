create or replace function private.can_submit_project_assessment(target_user_id uuid,target_assessment_id uuid)
returns boolean
language plpgsql
security definer
stable
set search_path to ''
as $function$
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
   and not exists(select 1 from public.assessment_attempts pat where pat.assessment_id=pa.id and pat.user_id=actor_id and pat.status='passed')) then return false; end if;
 else
  select count(*)::integer into required_count from public.lessons l where l.course_id=assessment_row.course_id and l.status in ('approved','published');
  select count(distinct lp.lesson_id)::integer into completed_count from public.lesson_progress lp join public.lessons l on l.id=lp.lesson_id
   where lp.user_id=actor_id and lp.completed=true and l.course_id=assessment_row.course_id and l.status in ('approved','published');
  if required_count=0 or completed_count<required_count then return false; end if;
  if exists(select 1 from public.assessments ma where ma.course_id=assessment_row.course_id and ma.module_id is not null and ma.status in ('approved','published')
   and not exists(select 1 from public.assessment_attempts mat where mat.assessment_id=ma.id and mat.user_id=actor_id and mat.status='passed')) then return false; end if;
 end if;
 return true;
end;
$function$;
revoke execute on function private.can_submit_project_assessment(uuid,uuid) from public,anon;
grant execute on function private.can_submit_project_assessment(uuid,uuid) to authenticated;

drop policy if exists project_submissions_owner_insert on public.project_submissions;
revoke insert on public.project_submissions from authenticated;
drop policy if exists project_submission_storage_owner_insert on storage.objects;
create policy project_submission_storage_owner_insert on storage.objects for insert to authenticated
with check (
 bucket_id='iprotracks-project-submissions'
 and (storage.foldername(name))[1]=(select auth.uid())::text
 and (storage.foldername(name))[2] is not null
 and private.can_submit_project_assessment((select auth.uid()),((storage.foldername(name))[2])::uuid)
);

create or replace function public.submit_project_submission(
 target_assessment_id uuid,
 target_storage_path text,
 target_original_filename text,
 target_file_size_bytes bigint,
 target_ai_score numeric default null,
 target_ai_feedback text default null,
 target_ai_criteria_scores jsonb default '{}'::jsonb,
 target_ai_confidence numeric default null,
 target_ai_model text default null
)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
 actor_id uuid := (select auth.uid());
 assessment_row record;
 enrollment_row record;
 next_attempt integer;
 submission_id uuid;
begin
 if actor_id is null then raise exception 'Not authenticated'; end if;
 if target_original_filename is null or length(trim(target_original_filename))<1 or length(target_original_filename)>255 then raise exception 'Filename must be 1–255 characters'; end if;
 if target_file_size_bytes is null or target_file_size_bytes<1 or target_file_size_bytes>15728640 then raise exception 'PDF size must be 1–15 MB'; end if;
 if target_ai_score is not null and (target_ai_score<0 or target_ai_score>100) then raise exception 'AI score must be 0–100'; end if;
 if target_ai_confidence is not null and (target_ai_confidence<0 or target_ai_confidence>1) then raise exception 'AI confidence must be 0–1'; end if;
 if length(coalesce(target_ai_feedback,''))>5000 then raise exception 'AI feedback is too long'; end if;
 if jsonb_typeof(coalesce(target_ai_criteria_scores,'{}'::jsonb))<>'object' then raise exception 'AI criteria scores must be an object'; end if;
 select a.id,a.course_id,a.module_id,a.attempts_allowed,a.passing_score,a.status,c.status as course_status
 into assessment_row from public.assessments a join public.courses c on c.id=a.course_id
 where a.id=target_assessment_id and a.assessment_type='project' for update of a;
 if not found or assessment_row.status not in ('approved','published') or assessment_row.course_status<>'published' then raise exception 'Project assessment is not published'; end if;
 if target_storage_path is null or (storage.foldername(target_storage_path))[1]<>actor_id::text or (storage.foldername(target_storage_path))[2]<>target_assessment_id::text or right(lower(target_storage_path),4)<>'.pdf' then raise exception 'Invalid private PDF storage path'; end if;
 if not exists(select 1 from storage.objects so where so.bucket_id='iprotracks-project-submissions' and so.name=target_storage_path) then raise exception 'The uploaded PDF was not found in private storage'; end if;
 if not private.can_submit_project_assessment(actor_id,target_assessment_id) then raise exception 'Complete the required lessons and prior module assessments, and wait for academic review before submitting'; end if;
 select e.id into enrollment_row from public.enrollments e where e.user_id=actor_id and e.course_id=assessment_row.course_id and e.status in ('active','completed') limit 1;
 if not found then raise exception 'An active course enrollment is required'; end if;
 select count(*)::integer+1 into next_attempt from public.project_submissions ps where ps.assessment_id=target_assessment_id and ps.user_id=actor_id;
 insert into public.project_submissions(assessment_id,user_id,enrollment_id,attempt_number,storage_path,original_filename,mime_type,file_size_bytes,status,ai_score,ai_feedback,ai_criteria_scores,ai_confidence,ai_model,review_required)
 values(target_assessment_id,actor_id,enrollment_row.id,next_attempt,target_storage_path,target_original_filename,'application/pdf',target_file_size_bytes,case when target_ai_score is null then 'submitted' else 'ai_reviewed' end,target_ai_score,target_ai_feedback,coalesce(target_ai_criteria_scores,'{}'::jsonb),target_ai_confidence,target_ai_model,true)
 returning id into submission_id;
 return submission_id;
end;
$function$;
revoke execute on function public.submit_project_submission(uuid,text,text,bigint,numeric,text,jsonb,numeric,text) from public,anon;
grant execute on function public.submit_project_submission(uuid,text,text,bigint,numeric,text,jsonb,numeric,text) to authenticated;
