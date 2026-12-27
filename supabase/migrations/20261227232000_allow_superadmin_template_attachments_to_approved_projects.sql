drop policy if exists project_template_staff_insert on storage.objects;
create policy project_template_staff_insert on storage.objects for insert to authenticated
with check (
 bucket_id='iprotracks-project-templates'
 and (storage.foldername(name))[1] is not null
 and (storage.foldername(name))[2] is not null
 and exists(
  select 1 from public.assessments a join public.courses c on c.id=a.course_id
  where a.id=((storage.foldername(name))[2])::uuid and c.id=((storage.foldername(name))[1])::uuid
   and a.assessment_type='project'
   and (
    (a.status='draft' and (
     private.current_profile_role() in ('academic_admin','admin','super_admin')
     or (private.current_profile_role() in ('instructor','instructional_designer') and c.instructor_id=(select auth.uid()))
    ))
    or (private.current_profile_role()='super_admin' and a.status in ('approved','published'))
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
   and (
    (a.status='draft' and (
     private.current_profile_role() in ('academic_admin','admin','super_admin')
     or (private.current_profile_role() in ('instructor','instructional_designer') and c.instructor_id=(select auth.uid()))
    ))
    or (private.current_profile_role()='super_admin' and a.status in ('approved','published'))
   )
 )
);
