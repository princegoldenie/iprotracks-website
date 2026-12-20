-- Permit academic admins to clean up failed draft creation transactions; retain existing admin delete authority.
drop policy if exists courses_delete_instructor_draft_or_staff on public.courses;
create policy courses_delete_instructor_draft_or_staff on public.courses
for delete to authenticated
using (
  (private.current_profile_role() = 'instructor' and instructor_id = (select auth.uid()) and status = 'draft')
  or (private.current_profile_role() = 'academic_admin' and status = 'draft')
  or private.current_profile_role() in ('admin','super_admin')
);