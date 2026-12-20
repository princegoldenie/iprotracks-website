-- Consolidate enrollment INSERT policies and cover assessment/certificate audit foreign keys.
drop policy if exists enrollments_insert_self_free_course on public.enrollments;
drop policy if exists enrollments_staff_insert on public.enrollments;
create policy enrollments_insert_self_or_staff on public.enrollments
for insert to authenticated
with check (
  (
    user_id = (select auth.uid())
    and status = 'active'
    and progress = 0
    and exists (
      select 1 from public.courses c
      where c.id = enrollments.course_id and c.status = 'published' and c.price = 0
    )
  )
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
);

create index if not exists assessment_attempts_graded_by_idx on public.assessment_attempts(graded_by);
create index if not exists assessments_created_by_idx on public.assessments(created_by);
create index if not exists assessments_lesson_id_idx on public.assessments(lesson_id);
create index if not exists assessments_published_by_idx on public.assessments(published_by);
create index if not exists assessments_reviewed_by_idx on public.assessments(reviewed_by);
create index if not exists course_certificates_issued_by_idx on public.course_certificates(issued_by);
create index if not exists course_certificates_revoked_by_idx on public.course_certificates(revoked_by);