drop policy if exists course_modules_select_authenticated_published_owner_staff_enrol on public.course_modules;
create policy course_modules_select_authenticated_published_owner_staff_enrol
on public.course_modules for select to authenticated
using (
  exists (
    select 1 from public.courses c
    where c.id = course_modules.course_id
      and (
        c.status = 'published'
        or c.instructor_id = (select auth.uid())
        or private.current_profile_role() = 'super_admin'
        or (private.current_profile_role() in ('academic_admin','admin') and c.status <> 'draft')
        or private.is_enrolled_in_course(c.id)
      )
  )
);

drop policy if exists lessons_select_published_or_owner_staff on public.lessons;
create policy lessons_select_published_or_owner_staff
on public.lessons for select to authenticated
using (
  exists (
    select 1 from public.courses c
    where c.id = lessons.course_id
      and (
        (lessons.status in ('approved','published') and c.status = 'published')
        or (lessons.status in ('approved','published') and private.is_enrolled_in_course(c.id))
        or c.instructor_id = (select auth.uid())
        or private.current_profile_role() = 'super_admin'
        or (private.current_profile_role() in ('academic_admin','admin') and c.status <> 'draft')
      )
  )
);

drop policy if exists assessments_select_authorized_grader on public.assessments;
create policy assessments_select_authorized_grader
on public.assessments for select to authenticated
using (
  exists (
    select 1 from public.grader_authorizations ga
    join public.courses c on c.id = ga.course_id
    where ga.course_id = assessments.course_id
      and ga.user_id = (select auth.uid())
      and ga.status = 'active' and ga.revoked_at is null
      and c.status <> 'draft'
  )
);

drop policy if exists assessments_select_enrolled_published_or_staff on public.assessments;
create policy assessments_select_enrolled_published_or_staff
on public.assessments for select to authenticated
using (
  (
    status in ('approved','published')
    and exists (select 1 from public.courses c where c.id = assessments.course_id and c.status = 'published')
    and private.is_enrolled_in_course(course_id)
  )
  or exists (select 1 from public.courses c where c.id = assessments.course_id and c.instructor_id = (select auth.uid()))
  or private.current_profile_role() = 'super_admin'
  or (
    private.current_profile_role() in ('academic_admin','admin')
    and exists (select 1 from public.courses c where c.id = assessments.course_id and c.status <> 'draft')
  )
);

drop policy if exists assessment_questions_select_authorized_grader on public.assessment_questions;
create policy assessment_questions_select_authorized_grader
on public.assessment_questions for select to authenticated
using (
  exists (
    select 1 from public.assessments a
    join public.grader_authorizations ga on ga.course_id = a.course_id
    join public.courses c on c.id = a.course_id
    where a.id = assessment_questions.assessment_id
      and ga.user_id = (select auth.uid())
      and ga.status = 'active' and ga.revoked_at is null
      and c.status <> 'draft'
  )
);

drop policy if exists assessment_questions_select_enrolled_or_staff on public.assessment_questions;
create policy assessment_questions_select_enrolled_or_staff
on public.assessment_questions for select to authenticated
using (
  exists (
    select 1 from public.assessments a
    join public.courses c on c.id = a.course_id
    where a.id = assessment_questions.assessment_id
      and a.status in ('approved','published')
      and c.status = 'published'
      and private.is_enrolled_in_course(c.id)
  )
  or exists (
    select 1 from public.assessments a
    join public.courses c on c.id = a.course_id
    where a.id = assessment_questions.assessment_id
      and c.instructor_id = (select auth.uid())
  )
  or private.current_profile_role() = 'super_admin'
  or (
    private.current_profile_role() in ('academic_admin','admin')
    and exists (
      select 1 from public.assessments a
      join public.courses c on c.id = a.course_id
      where a.id = assessment_questions.assessment_id and c.status <> 'draft'
    )
  )
);

drop policy if exists assessment_answer_keys_select_authorized_grader on public.assessment_answer_keys;
create policy assessment_answer_keys_select_authorized_grader
on public.assessment_answer_keys for select to authenticated
using (
  exists (
    select 1 from public.assessment_questions q
    join public.assessments a on a.id = q.assessment_id
    join public.courses c on c.id = a.course_id
    where q.id = assessment_answer_keys.question_id
      and (
        c.instructor_id = (select auth.uid())
        or private.current_profile_role() = 'super_admin'
        or (private.current_profile_role() in ('academic_admin','admin') and c.status <> 'draft')
        or exists (
          select 1 from public.grader_authorizations ga
          where ga.course_id = c.id and ga.user_id = (select auth.uid())
            and ga.status = 'active' and ga.revoked_at is null and c.status <> 'draft'
        )
      )
  )
);
