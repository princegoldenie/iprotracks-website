drop policy if exists project_submissions_staff_update on public.project_submissions;
drop policy if exists project_submissions_authorized_grader_select on public.project_submissions;
create policy project_submissions_authorized_grader_select on public.project_submissions for select to authenticated
using (
 exists (
  select 1 from public.assessments a join public.grader_authorizations ga on ga.course_id=a.course_id
  where a.id=assessment_id and ga.user_id=(select auth.uid()) and ga.status='active' and ga.revoked_at is null
 )
);
drop policy if exists project_submission_storage_authorized_grader_select on storage.objects;
create policy project_submission_storage_authorized_grader_select on storage.objects for select to authenticated
using (
 bucket_id='iprotracks-project-submissions'
 and exists (
  select 1 from public.assessments a join public.grader_authorizations ga on ga.course_id=a.course_id
  where a.id=((storage.foldername(name))[2])::uuid and ga.user_id=(select auth.uid()) and ga.status='active' and ga.revoked_at is null
 )
);
create or replace function public.finalize_project_submission(target_submission_id uuid, grade_score numeric, grade_feedback text)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
declare
 actor_id uuid := (select auth.uid());
 actor_role text;
 submission_row record;
 result_status text;
begin
 if actor_id is null then raise exception 'Not authenticated'; end if;
 if grade_score is null or grade_score < 0 or grade_score > 100 then raise exception 'Score must be between 0 and 100'; end if;
 if length(trim(coalesce(grade_feedback,''))) < 10 or length(coalesce(grade_feedback,'')) > 5000 then raise exception 'Feedback must be 10 to 5,000 characters'; end if;
 select p.role into actor_role from public.profiles p where p.id=actor_id;
 select ps.id,ps.status,a.passing_score,a.course_id,a.assessment_type
 into submission_row
 from public.project_submissions ps join public.assessments a on a.id=ps.assessment_id
 where ps.id=target_submission_id
 for update of ps;
 if not found or submission_row.assessment_type<>'project' or submission_row.status not in ('submitted','ai_reviewed','pending_review') then
  raise exception 'Only project submissions awaiting academic review can be finalized';
 end if;
 if actor_role is distinct from 'super_admin' and not exists(
  select 1 from public.grader_authorizations ga
  where ga.user_id=actor_id and ga.course_id=submission_row.course_id and ga.status='active' and ga.revoked_at is null
 ) then raise exception 'Project grading access has not been approved by IPPN Super Admin for this course'; end if;
 result_status:=case when grade_score>=submission_row.passing_score then 'accepted' else 'returned' end;
 update public.project_submissions
 set status=result_status,final_score=round(grade_score,2),final_feedback=trim(grade_feedback),
     review_required=false,reviewed_by=actor_id,reviewed_at=now(),updated_at=now()
 where id=target_submission_id;
 return result_status;
end;
$function$;
revoke execute on function public.finalize_project_submission(uuid,numeric,text) from public,anon;
grant execute on function public.finalize_project_submission(uuid,numeric,text) to authenticated;
