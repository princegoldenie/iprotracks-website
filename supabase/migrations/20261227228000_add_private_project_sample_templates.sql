alter table public.assessments add column if not exists template_storage_path text;
alter table public.assessments add column if not exists template_original_filename text;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('iprotracks-project-templates','iprotracks-project-templates',false,10485760,array['application/pdf'])
on conflict (id) do update set public=false,file_size_limit=10485760,allowed_mime_types=array['application/pdf'];
drop policy if exists project_template_staff_insert on storage.objects;
create policy project_template_staff_insert on storage.objects for insert to authenticated
with check (
 bucket_id='iprotracks-project-templates'
 and (storage.foldername(name))[1] is not null
 and (storage.foldername(name))[2] is not null
 and exists(
  select 1 from public.assessments a join public.courses c on c.id=a.course_id
  where a.id=((storage.foldername(name))[2])::uuid and c.id=((storage.foldername(name))[1])::uuid
   and a.assessment_type='project' and a.status='draft'
   and (
    private.current_profile_role() in ('academic_admin','admin','super_admin')
    or (private.current_profile_role() in ('instructor','instructional_designer') and c.instructor_id=(select auth.uid()))
   )
 )
);
drop policy if exists project_template_student_or_staff_select on storage.objects;
create policy project_template_student_or_staff_select on storage.objects for select to authenticated
using (
 bucket_id='iprotracks-project-templates'
 and exists(
  select 1 from public.assessments a join public.courses c on c.id=a.course_id
  where a.id=((storage.foldername(name))[2])::uuid and c.id=((storage.foldername(name))[1])::uuid
   and (
    (a.status in ('approved','published') and c.status='published' and exists(select 1 from public.enrollments e where e.user_id=(select auth.uid()) and e.course_id=c.id and e.status in ('active','completed')))
    or private.current_profile_role() in ('academic_admin','admin','super_admin')
    or (private.current_profile_role() in ('instructor','instructional_designer') and c.instructor_id=(select auth.uid()))
    or exists(select 1 from public.grader_authorizations ga where ga.user_id=(select auth.uid()) and ga.course_id=c.id and ga.status='active' and ga.revoked_at is null)
   )
 )
);
drop policy if exists project_template_staff_delete on storage.objects;
create policy project_template_staff_delete on storage.objects for delete to authenticated
using (
 bucket_id='iprotracks-project-templates'
 and exists(
  select 1 from public.assessments a join public.courses c on c.id=a.course_id
  where a.id=((storage.foldername(name))[2])::uuid and c.id=((storage.foldername(name))[1])::uuid
   and a.status='draft'
   and (
    private.current_profile_role() in ('academic_admin','admin','super_admin')
    or (private.current_profile_role() in ('instructor','instructional_designer') and c.instructor_id=(select auth.uid()))
   )
 )
);
