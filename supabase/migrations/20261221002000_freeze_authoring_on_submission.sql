-- Freeze instructor authoring after a course is submitted for academic review.
drop policy if exists courses_insert_instructor_or_staff on public.courses;
create policy courses_insert_instructor_or_staff on public.courses
for insert to authenticated
with check (
  (private.current_profile_role() = 'instructor' and instructor_id = (select auth.uid()) and status = 'draft')
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
);

drop policy if exists courses_update_instructor_or_staff on public.courses;
create policy courses_update_instructor_or_staff on public.courses
for update to authenticated
using (
  (private.current_profile_role() = 'instructor' and instructor_id = (select auth.uid()) and status = 'draft')
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
)
with check (
  (private.current_profile_role() = 'instructor' and instructor_id = (select auth.uid()) and status in ('draft','submitted'))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
);

drop policy if exists lessons_insert_instructor_or_staff on public.lessons;
create policy lessons_insert_instructor_or_staff on public.lessons
for insert to authenticated
with check (
  (private.current_profile_role() = 'instructor' and status = 'draft' and exists (
    select 1 from public.courses c
    where c.id = lessons.course_id and c.instructor_id = (select auth.uid()) and c.status = 'draft'
  ))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
);

drop policy if exists lessons_update_instructor_own_or_staff on public.lessons;
create policy lessons_update_instructor_own_or_staff on public.lessons
for update to authenticated
using (
  (private.current_profile_role() = 'instructor' and exists (
    select 1 from public.courses c
    where c.id = lessons.course_id and c.instructor_id = (select auth.uid()) and c.status = 'draft'
  ))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
)
with check (
  (private.current_profile_role() = 'instructor' and status = 'draft' and exists (
    select 1 from public.courses c
    where c.id = lessons.course_id and c.instructor_id = (select auth.uid()) and c.status = 'draft'
  ))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
);

drop policy if exists lessons_delete_instructor_own_or_staff on public.lessons;
create policy lessons_delete_instructor_own_or_staff on public.lessons
for delete to authenticated
using (
  (private.current_profile_role() = 'instructor' and exists (
    select 1 from public.courses c
    where c.id = lessons.course_id and c.instructor_id = (select auth.uid()) and c.status = 'draft'
  ))
  or private.current_profile_role() in ('admin','super_admin')
);