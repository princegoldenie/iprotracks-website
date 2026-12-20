-- Allow course instructors to draft/revise assessments for their own already-published courses.
drop policy if exists assessments_insert_author_or_staff on public.assessments;
create policy assessments_insert_author_or_staff on public.assessments
for insert to authenticated
with check (
  created_by = (select auth.uid()) and (
    (private.current_profile_role() = 'instructor' and status = 'draft' and exists (
      select 1 from public.courses c where c.id = assessments.course_id and c.instructor_id = (select auth.uid()) and c.status in ('draft','published')
    ))
    or private.current_profile_role() in ('academic_admin','admin','super_admin')
  )
);

drop policy if exists assessments_update_author_or_staff on public.assessments;
create policy assessments_update_author_or_staff on public.assessments
for update to authenticated
using (
  (private.current_profile_role() = 'instructor' and status in ('draft','submitted') and exists (
    select 1 from public.courses c where c.id = assessments.course_id and c.instructor_id = (select auth.uid()) and c.status in ('draft','published')
  ))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
)
with check (
  (private.current_profile_role() = 'instructor' and status in ('draft','submitted') and exists (
    select 1 from public.courses c where c.id = assessments.course_id and c.instructor_id = (select auth.uid()) and c.status in ('draft','published')
  ))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
);

drop policy if exists assessment_questions_insert_author_or_staff on public.assessment_questions;
create policy assessment_questions_insert_author_or_staff on public.assessment_questions
for insert to authenticated
with check (
  exists (
    select 1 from public.assessments a join public.courses c on c.id = a.course_id
    where a.id = assessment_questions.assessment_id and a.status = 'draft'
      and c.status in ('draft','published') and c.instructor_id = (select auth.uid())
      and private.current_profile_role() = 'instructor'
  )
  or (private.current_profile_role() in ('academic_admin','admin','super_admin') and exists (
    select 1 from public.assessments a where a.id=assessment_questions.assessment_id and a.status='draft'
  ))
);

drop policy if exists assessment_questions_update_author_or_staff on public.assessment_questions;
create policy assessment_questions_update_author_or_staff on public.assessment_questions
for update to authenticated
using (
  exists (
    select 1 from public.assessments a join public.courses c on c.id = a.course_id
    where a.id = assessment_questions.assessment_id and a.status = 'draft'
      and c.status in ('draft','published') and c.instructor_id = (select auth.uid())
      and private.current_profile_role() = 'instructor'
  )
  or (private.current_profile_role() in ('academic_admin','admin','super_admin') and exists (
    select 1 from public.assessments a where a.id=assessment_questions.assessment_id and a.status='draft'
  ))
)
with check (
  exists (
    select 1 from public.assessments a join public.courses c on c.id = a.course_id
    where a.id = assessment_questions.assessment_id and a.status = 'draft'
      and c.status in ('draft','published') and c.instructor_id = (select auth.uid())
      and private.current_profile_role() = 'instructor'
  )
  or (private.current_profile_role() in ('academic_admin','admin','super_admin') and exists (
    select 1 from public.assessments a where a.id=assessment_questions.assessment_id and a.status='draft'
  ))
);

drop policy if exists assessment_questions_delete_author_or_staff on public.assessment_questions;
create policy assessment_questions_delete_author_or_staff on public.assessment_questions
for delete to authenticated
using (
  exists (
    select 1 from public.assessments a join public.courses c on c.id = a.course_id
    where a.id = assessment_questions.assessment_id and a.status = 'draft'
      and c.status in ('draft','published') and c.instructor_id = (select auth.uid())
      and private.current_profile_role() = 'instructor'
  )
  or (private.current_profile_role() in ('admin','super_admin') and exists (
    select 1 from public.assessments a where a.id=assessment_questions.assessment_id and a.status='draft'
  ))
);

drop policy if exists assessment_answer_keys_staff_or_course_instructor on public.assessment_answer_keys;
create policy assessment_answer_keys_staff_or_course_instructor on public.assessment_answer_keys
for all to authenticated
using (
  private.current_profile_role() in ('academic_admin','admin','super_admin')
  or (private.current_profile_role() = 'instructor' and exists (
    select 1 from public.assessment_questions q join public.assessments a on a.id=q.assessment_id join public.courses c on c.id=a.course_id
    where q.id=assessment_answer_keys.question_id and c.instructor_id=(select auth.uid()) and c.status in ('draft','published') and a.status='draft'
  ))
)
with check (
  private.current_profile_role() in ('academic_admin','admin','super_admin')
  or (private.current_profile_role() = 'instructor' and exists (
    select 1 from public.assessment_questions q join public.assessments a on a.id=q.assessment_id join public.courses c on c.id=a.course_id
    where q.id=assessment_answer_keys.question_id and c.instructor_id=(select auth.uid()) and c.status in ('draft','published') and a.status='draft'
  ))
);