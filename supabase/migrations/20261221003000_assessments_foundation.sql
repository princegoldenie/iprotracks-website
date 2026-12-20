-- Assessments foundation: quizzes and practical projects with private answer keys and immutable learner submissions.
create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete set null,
  assessment_type text not null check (assessment_type in ('quiz','project')),
  title text not null check (length(trim(title)) between 3 and 180),
  description text,
  passing_score integer not null default 70 check (passing_score between 0 and 100),
  attempts_allowed integer not null default 3 check (attempts_allowed between 1 and 10),
  status text not null default 'draft' check (status in ('draft','submitted','approved','published','archived')),
  created_by uuid not null references auth.users(id) on delete restrict,
  review_notes text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  published_by uuid references auth.users(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.assessment_questions (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  prompt text not null check (length(trim(prompt)) between 3 and 5000),
  question_type text not null check (question_type in ('multiple_choice','short_answer')),
  options jsonb not null default '[]'::jsonb check (jsonb_typeof(options) = 'array'),
  points integer not null default 1 check (points between 1 and 100),
  order_number integer not null default 1 check (order_number between 1 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (assessment_id, order_number)
);

create table if not exists public.assessment_answer_keys (
  question_id uuid primary key references public.assessment_questions(id) on delete cascade,
  correct_answer text,
  explanation text,
  updated_at timestamptz not null default now()
);

create table if not exists public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  attempt_number integer not null check (attempt_number between 1 and 10),
  answers jsonb not null default '{}'::jsonb check (jsonb_typeof(answers) = 'object'),
  score numeric(5,2) check (score between 0 and 100),
  status text not null default 'submitted' check (status in ('submitted','graded','passed','failed')),
  feedback text,
  submitted_at timestamptz not null default now(),
  graded_by uuid references auth.users(id) on delete set null,
  graded_at timestamptz,
  unique (assessment_id, user_id, attempt_number)
);

create index if not exists assessments_course_status_idx on public.assessments(course_id,status);
create index if not exists assessment_questions_order_idx on public.assessment_questions(assessment_id,order_number);
create index if not exists assessment_attempts_user_assessment_idx on public.assessment_attempts(user_id,assessment_id,submitted_at desc);

alter table public.assessments enable row level security;
alter table public.assessment_questions enable row level security;
alter table public.assessment_answer_keys enable row level security;
alter table public.assessment_attempts enable row level security;

drop policy if exists assessments_select_enrolled_published_or_staff on public.assessments;
create policy assessments_select_enrolled_published_or_staff on public.assessments
for select to authenticated
using (
  (status = 'published' and exists (
    select 1 from public.courses c where c.id = assessments.course_id and c.status = 'published'
  ) and exists (
    select 1 from public.enrollments e where e.course_id = assessments.course_id and e.user_id = (select auth.uid()) and e.status in ('active','completed')
  ))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
  or (private.current_profile_role() = 'instructor' and exists (
    select 1 from public.courses c where c.id = assessments.course_id and c.instructor_id = (select auth.uid())
  ))
);

drop policy if exists assessments_insert_author_or_staff on public.assessments;
create policy assessments_insert_author_or_staff on public.assessments
for insert to authenticated
with check (
  created_by = (select auth.uid()) and (
    (private.current_profile_role() = 'instructor' and status = 'draft' and exists (
      select 1 from public.courses c where c.id = assessments.course_id and c.instructor_id = (select auth.uid()) and c.status = 'draft'
    ))
    or private.current_profile_role() in ('academic_admin','admin','super_admin')
  )
);

drop policy if exists assessments_update_author_or_staff on public.assessments;
create policy assessments_update_author_or_staff on public.assessments
for update to authenticated
using (
  (private.current_profile_role() = 'instructor' and exists (
    select 1 from public.courses c where c.id = assessments.course_id and c.instructor_id = (select auth.uid()) and c.status = 'draft'
  ))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
)
with check (
  (private.current_profile_role() = 'instructor' and status in ('draft','submitted') and exists (
    select 1 from public.courses c where c.id = assessments.course_id and c.instructor_id = (select auth.uid()) and c.status = 'draft'
  ))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
);

drop policy if exists assessments_delete_author_draft_or_staff on public.assessments;
create policy assessments_delete_author_draft_or_staff on public.assessments
for delete to authenticated
using (
  (private.current_profile_role() = 'instructor' and status = 'draft' and exists (
    select 1 from public.courses c where c.id = assessments.course_id and c.instructor_id = (select auth.uid()) and c.status = 'draft'
  ))
  or private.current_profile_role() in ('admin','super_admin')
);

drop policy if exists assessment_questions_select_enrolled_or_staff on public.assessment_questions;
create policy assessment_questions_select_enrolled_or_staff on public.assessment_questions
for select to authenticated
using (
  exists (
    select 1 from public.assessments a
    where a.id = assessment_questions.assessment_id and a.status = 'published'
      and exists (select 1 from public.courses c where c.id = a.course_id and c.status = 'published')
      and exists (select 1 from public.enrollments e where e.course_id = a.course_id and e.user_id = (select auth.uid()) and e.status in ('active','completed'))
  )
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
  or (private.current_profile_role() = 'instructor' and exists (
    select 1 from public.assessments a join public.courses c on c.id = a.course_id
    where a.id = assessment_questions.assessment_id and c.instructor_id = (select auth.uid())
  ))
);

drop policy if exists assessment_questions_insert_author_or_staff on public.assessment_questions;
create policy assessment_questions_insert_author_or_staff on public.assessment_questions
for insert to authenticated
with check (
  exists (
    select 1 from public.assessments a join public.courses c on c.id = a.course_id
    where a.id = assessment_questions.assessment_id and a.status = 'draft'
      and c.status = 'draft' and c.instructor_id = (select auth.uid())
      and private.current_profile_role() = 'instructor'
  )
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
);

drop policy if exists assessment_questions_update_author_or_staff on public.assessment_questions;
create policy assessment_questions_update_author_or_staff on public.assessment_questions
for update to authenticated
using (
  exists (
    select 1 from public.assessments a join public.courses c on c.id = a.course_id
    where a.id = assessment_questions.assessment_id and a.status = 'draft'
      and c.status = 'draft' and c.instructor_id = (select auth.uid())
      and private.current_profile_role() = 'instructor'
  )
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
)
with check (
  exists (
    select 1 from public.assessments a join public.courses c on c.id = a.course_id
    where a.id = assessment_questions.assessment_id and a.status = 'draft'
      and c.status = 'draft' and c.instructor_id = (select auth.uid())
      and private.current_profile_role() = 'instructor'
  )
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
);

drop policy if exists assessment_questions_delete_author_or_staff on public.assessment_questions;
create policy assessment_questions_delete_author_or_staff on public.assessment_questions
for delete to authenticated
using (
  exists (
    select 1 from public.assessments a join public.courses c on c.id = a.course_id
    where a.id = assessment_questions.assessment_id and a.status = 'draft'
      and c.status = 'draft' and c.instructor_id = (select auth.uid())
      and private.current_profile_role() = 'instructor'
  )
  or private.current_profile_role() in ('admin','super_admin')
);

-- Answer keys intentionally have no learner SELECT policy.
drop policy if exists assessment_answer_keys_staff_or_course_instructor on public.assessment_answer_keys;
create policy assessment_answer_keys_staff_or_course_instructor on public.assessment_answer_keys
for all to authenticated
using (
  private.current_profile_role() in ('academic_admin','admin','super_admin')
  or (private.current_profile_role() = 'instructor' and exists (
    select 1 from public.assessment_questions q join public.assessments a on a.id=q.assessment_id join public.courses c on c.id=a.course_id
    where q.id=assessment_answer_keys.question_id and c.instructor_id=(select auth.uid()) and c.status='draft' and a.status='draft'
  ))
)
with check (
  private.current_profile_role() in ('academic_admin','admin','super_admin')
  or (private.current_profile_role() = 'instructor' and exists (
    select 1 from public.assessment_questions q join public.assessments a on a.id=q.assessment_id join public.courses c on c.id=a.course_id
    where q.id=assessment_answer_keys.question_id and c.instructor_id=(select auth.uid()) and c.status='draft' and a.status='draft'
  ))
);

drop policy if exists assessment_attempts_select_owner_or_staff on public.assessment_attempts;
create policy assessment_attempts_select_owner_or_staff on public.assessment_attempts
for select to authenticated
using (
  user_id = (select auth.uid())
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
  or (private.current_profile_role() = 'instructor' and exists (
    select 1 from public.assessments a join public.courses c on c.id=a.course_id
    where a.id=assessment_attempts.assessment_id and c.instructor_id=(select auth.uid())
  ))
);

drop policy if exists assessment_attempts_insert_enrolled_learner on public.assessment_attempts;
create policy assessment_attempts_insert_enrolled_learner on public.assessment_attempts
for insert to authenticated
with check (
  user_id = (select auth.uid()) and score is null and status='submitted' and graded_by is null and graded_at is null
  and exists (
    select 1 from public.assessments a join public.courses c on c.id=a.course_id
    join public.enrollments e on e.course_id=a.course_id
    where a.id=assessment_attempts.assessment_id and a.status='published' and c.status='published'
      and e.user_id=(select auth.uid()) and e.status='active'
  )
);

drop policy if exists assessment_attempts_update_staff_or_course_instructor on public.assessment_attempts;
create policy assessment_attempts_update_staff_or_course_instructor on public.assessment_attempts
for update to authenticated
using (
  private.current_profile_role() in ('academic_admin','admin','super_admin')
  or (private.current_profile_role()='instructor' and exists (
    select 1 from public.assessments a join public.courses c on c.id=a.course_id
    where a.id=assessment_attempts.assessment_id and c.instructor_id=(select auth.uid())
  ))
)
with check (
  private.current_profile_role() in ('academic_admin','admin','super_admin')
  or (private.current_profile_role()='instructor' and exists (
    select 1 from public.assessments a join public.courses c on c.id=a.course_id
    where a.id=assessment_attempts.assessment_id and c.instructor_id=(select auth.uid())
  ))
);

grant select,insert,update,delete on public.assessments to authenticated;
grant select,insert,update,delete on public.assessment_questions to authenticated;
grant select,insert,update,delete on public.assessment_answer_keys to authenticated;
grant select,insert,update on public.assessment_attempts to authenticated;