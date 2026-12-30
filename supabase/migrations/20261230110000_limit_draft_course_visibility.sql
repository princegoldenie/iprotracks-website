drop policy if exists courses_select_published_or_owner_staff on public.courses;

create policy courses_select_published_or_owner_staff
on public.courses
for select
to authenticated
using (
  status = 'published'
  or instructor_id = (select auth.uid())
  or private.current_profile_role() = 'super_admin'
  or (
    private.current_profile_role() in ('academic_admin','admin')
    and status <> 'draft'
  )
  or private.is_enrolled_in_course(id)
);
