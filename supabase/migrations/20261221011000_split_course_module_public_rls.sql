-- Split anonymous public module access from the enrolled-user helper, which is authenticated-only.
drop policy if exists course_modules_select_published_or_owner_staff on public.course_modules;

create policy course_modules_select_public_published on public.course_modules
for select to anon
using (exists(select 1 from public.courses c where c.id=course_modules.course_id and c.status='published'));

create policy course_modules_select_authenticated_published_owner_staff_enrolled on public.course_modules
for select to authenticated
using (
  exists(select 1 from public.courses c where c.id=course_modules.course_id and c.status='published')
  or exists(select 1 from public.courses c where c.id=course_modules.course_id and c.instructor_id=(select auth.uid()))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
  or private.is_enrolled_in_course(course_modules.course_id)
);