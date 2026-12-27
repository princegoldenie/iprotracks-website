create table if not exists public.project_submissions (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  enrollment_id uuid not null references public.enrollments(id) on delete cascade,
  attempt_number integer not null check (attempt_number > 0),
  storage_path text not null unique,
  original_filename text not null check (char_length(original_filename) between 1 and 255),
  mime_type text not null check (mime_type = 'application/pdf'),
  file_size_bytes bigint not null check (file_size_bytes > 0 and file_size_bytes <= 15728640),
  status text not null default 'submitted' check (status in ('submitted','ai_reviewed','pending_review','graded','returned','accepted')),
  ai_score numeric(5,2) check (ai_score between 0 and 100),
  ai_feedback text,
  ai_criteria_scores jsonb not null default '{}'::jsonb,
  ai_confidence numeric(4,3) check (ai_confidence between 0 and 1),
  ai_model text,
  review_required boolean not null default true,
  final_score numeric(5,2) check (final_score between 0 and 100),
  final_feedback text,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (assessment_id,user_id,attempt_number)
);
create index if not exists project_submissions_owner_assessment_idx on public.project_submissions(user_id,assessment_id,submitted_at desc);
create index if not exists project_submissions_assessment_status_idx on public.project_submissions(assessment_id,status,submitted_at);
alter table public.project_submissions enable row level security;
grant select,insert on public.project_submissions to authenticated;
drop policy if exists project_submissions_owner_select on public.project_submissions;
create policy project_submissions_owner_select on public.project_submissions for select to authenticated
using (user_id=(select auth.uid()));
drop policy if exists project_submissions_owner_insert on public.project_submissions;
create policy project_submissions_owner_insert on public.project_submissions for insert to authenticated
with check (
 user_id=(select auth.uid())
 and exists(select 1 from public.enrollments e where e.id=enrollment_id and e.user_id=(select auth.uid()) and e.course_id=(select a.course_id from public.assessments a where a.id=assessment_id) and e.status in ('active','completed'))
 and exists(select 1 from public.assessments a where a.id=assessment_id and a.assessment_type='project' and a.status in ('approved','published'))
);
drop policy if exists project_submissions_staff_select on public.project_submissions;
create policy project_submissions_staff_select on public.project_submissions for select to authenticated
using (
 private.current_profile_role() in ('academic_admin','admin','super_admin')
 or exists(select 1 from public.assessments a join public.courses c on c.id=a.course_id where a.id=assessment_id and c.instructor_id=(select auth.uid()))
);
drop policy if exists project_submissions_staff_update on public.project_submissions;
create policy project_submissions_staff_update on public.project_submissions for update to authenticated
using (
 private.current_profile_role() in ('academic_admin','admin','super_admin')
 or (private.current_profile_role()='instructor' and exists(select 1 from public.assessments a join public.courses c on c.id=a.course_id where a.id=assessment_id and c.instructor_id=(select auth.uid())))
)
with check (
 private.current_profile_role() in ('academic_admin','admin','super_admin')
 or (private.current_profile_role()='instructor' and exists(select 1 from public.assessments a join public.courses c on c.id=a.course_id where a.id=assessment_id and c.instructor_id=(select auth.uid())))
);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('iprotracks-project-submissions','iprotracks-project-submissions',false,15728640,array['application/pdf'])
on conflict (id) do update set public=false,file_size_limit=15728640,allowed_mime_types=array['application/pdf'];
drop policy if exists project_submission_storage_owner_insert on storage.objects;
create policy project_submission_storage_owner_insert on storage.objects for insert to authenticated
with check (
 bucket_id='iprotracks-project-submissions'
 and (storage.foldername(name))[1]=(select auth.uid())::text
 and exists(select 1 from public.assessments a join public.enrollments e on e.course_id=a.course_id where a.id=((storage.foldername(name))[2])::uuid and a.assessment_type='project' and a.status in ('approved','published') and e.user_id=(select auth.uid()) and e.status in ('active','completed'))
);
drop policy if exists project_submission_storage_owner_select on storage.objects;
create policy project_submission_storage_owner_select on storage.objects for select to authenticated
using (
 bucket_id='iprotracks-project-submissions'
 and (
  (storage.foldername(name))[1]=(select auth.uid())::text
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
  or exists(select 1 from public.assessments a join public.courses c on c.id=a.course_id where a.id=((storage.foldername(name))[2])::uuid and c.instructor_id=(select auth.uid()))
 )
);
