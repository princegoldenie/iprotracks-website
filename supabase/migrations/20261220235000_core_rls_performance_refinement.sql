-- Performance refinement: cover foreign keys and consolidate overlapping course UPDATE policies.
create index if not exists courses_instructor_id_idx on public.courses(instructor_id);
create index if not exists enrollments_course_id_idx on public.enrollments(course_id);
create index if not exists lesson_progress_lesson_id_idx on public.lesson_progress(lesson_id);
create index if not exists payments_course_id_idx on public.payments(course_id);
create index if not exists payments_user_id_idx on public.payments(user_id);
create index if not exists payments_verified_by_idx on public.payments(verified_by);

drop policy if exists courses_staff_update on public.courses;
drop policy if exists courses_update_instructor_own_draft on public.courses;
create policy courses_update_instructor_or_staff on public.courses
for update to authenticated
using (
  (private.current_profile_role() = 'instructor' and instructor_id = (select auth.uid()) and status in ('draft','submitted'))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
)
with check (
  (private.current_profile_role() = 'instructor' and instructor_id = (select auth.uid()) and status in ('draft','submitted'))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
);