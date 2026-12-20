-- iProTracks course platform foundation: explicit grants, RLS, and core lifecycle fields.
-- Existing records were audited; public tables were empty at migration authoring time.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

alter table public.profiles
  alter column role set default 'student',
  alter column role set not null;
alter table public.profiles add column if not exists updated_at timestamptz not null default now();
do $$ begin
  if not exists (select 1 from pg_constraint where conname='profiles_role_check' and conrelid='public.profiles'::regclass) then
    alter table public.profiles add constraint profiles_role_check
      check (role in ('student','instructor','academic_admin','admin','super_admin'));
  end if;
  if not exists (select 1 from pg_constraint where conname='profiles_id_auth_users_fkey' and conrelid='public.profiles'::regclass) then
    alter table public.profiles add constraint profiles_id_auth_users_fkey
      foreign key (id) references auth.users(id) on delete cascade;
  end if;
end $$;

alter table public.courses
  alter column title set not null,
  alter column instructor_id drop default;
alter table public.courses add column if not exists status text not null default 'draft';
alter table public.courses add column if not exists category text;
alter table public.courses add column if not exists level text;
alter table public.courses add column if not exists duration_hours integer;
alter table public.courses add column if not exists price numeric(12,2) not null default 0;
alter table public.courses add column if not exists currency text not null default 'NGN';
alter table public.courses add column if not exists learning_objectives jsonb not null default '[]'::jsonb;
alter table public.courses add column if not exists updated_at timestamptz not null default now();
do $$ begin
  if not exists (select 1 from pg_constraint where conname='courses_status_check' and conrelid='public.courses'::regclass) then
    alter table public.courses add constraint courses_status_check
      check (status in ('draft','submitted','approved','published','rejected','archived'));
  end if;
  if not exists (select 1 from pg_constraint where conname='courses_price_nonnegative_check' and conrelid='public.courses'::regclass) then
    alter table public.courses add constraint courses_price_nonnegative_check check (price >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname='courses_instructor_id_profiles_fkey' and conrelid='public.courses'::regclass) then
    alter table public.courses add constraint courses_instructor_id_profiles_fkey
      foreign key (instructor_id) references public.profiles(id) on delete set null;
  end if;
end $$;

alter table public.lessons
  alter column course_id set not null;
alter table public.lessons add column if not exists description text;
alter table public.lessons add column if not exists status text not null default 'draft';
alter table public.lessons add column if not exists lesson_type text not null default 'text';
alter table public.lessons add column if not exists resource_links jsonb not null default '[]'::jsonb;
alter table public.lessons add column if not exists updated_at timestamptz not null default now();
do $$ begin
  if not exists (select 1 from pg_constraint where conname='lessons_status_check' and conrelid='public.lessons'::regclass) then
    alter table public.lessons add constraint lessons_status_check
      check (status in ('draft','submitted','approved','published','rejected'));
  end if;
  if not exists (select 1 from pg_constraint where conname='lessons_course_order_unique' and conrelid='public.lessons'::regclass) then
    alter table public.lessons add constraint lessons_course_order_unique unique (course_id, order_number);
  end if;
end $$;

alter table public.enrollments
  alter column user_id set not null,
  alter column course_id set not null,
  alter column progress set not null,
  alter column status set not null;
do $$ begin
  if not exists (select 1 from pg_constraint where conname='enrollments_user_id_auth_users_fkey' and conrelid='public.enrollments'::regclass) then
    alter table public.enrollments add constraint enrollments_user_id_auth_users_fkey
      foreign key (user_id) references auth.users(id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname='enrollments_course_id_courses_fkey' and conrelid='public.enrollments'::regclass) then
    alter table public.enrollments add constraint enrollments_course_id_courses_fkey
      foreign key (course_id) references public.courses(id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname='enrollments_progress_check' and conrelid='public.enrollments'::regclass) then
    alter table public.enrollments add constraint enrollments_progress_check check (progress between 0 and 100);
  end if;
  if not exists (select 1 from pg_constraint where conname='enrollments_status_check' and conrelid='public.enrollments'::regclass) then
    alter table public.enrollments add constraint enrollments_status_check
      check (status in ('pending','active','completed','cancelled'));
  end if;
  if not exists (select 1 from pg_constraint where conname='enrollments_user_course_unique' and conrelid='public.enrollments'::regclass) then
    alter table public.enrollments add constraint enrollments_user_course_unique unique (user_id, course_id);
  end if;
end $$;

alter table public.lesson_progress
  alter column user_id set not null,
  alter column lesson_id set not null,
  alter column completed set not null;
create unique index if not exists lesson_progress_user_lesson_unique
  on public.lesson_progress(user_id, lesson_id);

alter table public.payments
  alter column user_id set not null,
  alter column status set not null;
alter table public.payments add column if not exists amount numeric(12,2) not null default 0;
alter table public.payments add column if not exists currency text not null default 'NGN';
alter table public.payments add column if not exists payment_method text not null default 'bank_transfer';
alter table public.payments add column if not exists admin_note text;
alter table public.payments add column if not exists verified_by uuid references auth.users(id) on delete set null;
alter table public.payments add column if not exists verified_at timestamptz;
do $$ begin
  if not exists (select 1 from pg_constraint where conname='payments_user_id_auth_users_fkey' and conrelid='public.payments'::regclass) then
    alter table public.payments add constraint payments_user_id_auth_users_fkey
      foreign key (user_id) references auth.users(id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname='payments_course_id_courses_fkey' and conrelid='public.payments'::regclass) then
    alter table public.payments add constraint payments_course_id_courses_fkey
      foreign key (course_id) references public.courses(id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname='payments_amount_nonnegative_check' and conrelid='public.payments'::regclass) then
    alter table public.payments add constraint payments_amount_nonnegative_check check (amount >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname='payments_status_check' and conrelid='public.payments'::regclass) then
    alter table public.payments add constraint payments_status_check check (status in ('pending','approved','rejected','cancelled'));
  end if;
end $$;
create unique index if not exists payments_reference_unique
  on public.payments(reference) where reference is not null;

-- Harden the existing signup trigger function: fixed search_path and no direct RPC execution.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public.profiles (id, full_name, email, role, updated_at)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), 'Learner'),
    new.email,
    'student',
    now()
  );
  return new;
end;
$function$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- RLS is enabled; remove broad table grants and restore only the needed operations.
revoke all on all tables in schema public from anon, authenticated;
grant select on public.courses, public.lessons to anon;
grant select on public.profiles, public.courses, public.lessons, public.enrollments, public.lesson_progress, public.payments to authenticated;
grant insert, update, delete on public.courses, public.lessons to authenticated;
grant insert, update on public.enrollments, public.lesson_progress, public.payments to authenticated;
grant update (full_name) on public.profiles to authenticated;

create or replace function private.current_profile_role()
returns text
language sql
stable
security definer
set search_path = ''
as $function$
  select p.role from public.profiles as p where p.id = (select auth.uid()) limit 1
$function$;
revoke all on function private.current_profile_role() from public, anon;
grant execute on function private.current_profile_role() to authenticated;

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.enrollments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.payments enable row level security;
alter table public.users enable row level security;

drop policy if exists profiles_select_own_or_staff on public.profiles;
create policy profiles_select_own_or_staff on public.profiles
for select to authenticated
using (id = (select auth.uid()) or private.current_profile_role() in ('academic_admin','admin','super_admin'));

drop policy if exists profiles_update_own_name on public.profiles;
create policy profiles_update_own_name on public.profiles
for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()) and role = private.current_profile_role());

drop policy if exists courses_select_published_anon on public.courses;
create policy courses_select_published_anon on public.courses
for select to anon
using (status = 'published');

drop policy if exists courses_select_published_or_owner_staff on public.courses;
create policy courses_select_published_or_owner_staff on public.courses
for select to authenticated
using (status = 'published' or instructor_id = (select auth.uid()) or private.current_profile_role() in ('academic_admin','admin','super_admin'));

drop policy if exists courses_insert_instructor_or_staff on public.courses;
create policy courses_insert_instructor_or_staff on public.courses
for insert to authenticated
with check (
  (private.current_profile_role() = 'instructor' and instructor_id = (select auth.uid()) and status in ('draft','submitted'))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
);

drop policy if exists courses_update_instructor_own_draft on public.courses;
create policy courses_update_instructor_own_draft on public.courses
for update to authenticated
using (private.current_profile_role() = 'instructor' and instructor_id = (select auth.uid()) and status in ('draft','submitted'))
with check (private.current_profile_role() = 'instructor' and instructor_id = (select auth.uid()) and status in ('draft','submitted'));

drop policy if exists courses_staff_update on public.courses;
create policy courses_staff_update on public.courses
for update to authenticated
using (private.current_profile_role() in ('academic_admin','admin','super_admin'))
with check (private.current_profile_role() in ('academic_admin','admin','super_admin'));

drop policy if exists courses_delete_instructor_draft_or_staff on public.courses;
create policy courses_delete_instructor_draft_or_staff on public.courses
for delete to authenticated
using ((private.current_profile_role() = 'instructor' and instructor_id = (select auth.uid()) and status = 'draft') or private.current_profile_role() in ('admin','super_admin'));

drop policy if exists lessons_select_published_anon on public.lessons;
create policy lessons_select_published_anon on public.lessons
for select to anon
using (status in ('approved','published') and exists (select 1 from public.courses c where c.id = lessons.course_id and c.status = 'published'));

drop policy if exists lessons_select_published_or_owner_staff on public.lessons;
create policy lessons_select_published_or_owner_staff on public.lessons
for select to authenticated
using (
  (status in ('approved','published') and exists (select 1 from public.courses c where c.id = lessons.course_id and c.status = 'published'))
  or exists (select 1 from public.courses c where c.id = lessons.course_id and c.instructor_id = (select auth.uid()))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
);

drop policy if exists lessons_insert_instructor_or_staff on public.lessons;
create policy lessons_insert_instructor_or_staff on public.lessons
for insert to authenticated
with check (
  (private.current_profile_role() = 'instructor' and status in ('draft','submitted') and exists (select 1 from public.courses c where c.id = lessons.course_id and c.instructor_id = (select auth.uid()) and c.status in ('draft','submitted')))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
);

drop policy if exists lessons_update_instructor_own_or_staff on public.lessons;
create policy lessons_update_instructor_own_or_staff on public.lessons
for update to authenticated
using (
  (private.current_profile_role() = 'instructor' and exists (select 1 from public.courses c where c.id = lessons.course_id and c.instructor_id = (select auth.uid()) and c.status in ('draft','submitted')))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
)
with check (
  (private.current_profile_role() = 'instructor' and status in ('draft','submitted') and exists (select 1 from public.courses c where c.id = lessons.course_id and c.instructor_id = (select auth.uid()) and c.status in ('draft','submitted')))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
);

drop policy if exists lessons_delete_instructor_own_or_staff on public.lessons;
create policy lessons_delete_instructor_own_or_staff on public.lessons
for delete to authenticated
using (
  (private.current_profile_role() = 'instructor' and exists (select 1 from public.courses c where c.id = lessons.course_id and c.instructor_id = (select auth.uid()) and c.status = 'draft'))
  or private.current_profile_role() in ('admin','super_admin')
);

drop policy if exists enrollments_select_owner_instructor_staff on public.enrollments;
create policy enrollments_select_owner_instructor_staff on public.enrollments
for select to authenticated
using (
  user_id = (select auth.uid())
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
  or exists (select 1 from public.courses c where c.id = enrollments.course_id and c.instructor_id = (select auth.uid()))
);

drop policy if exists enrollments_staff_insert on public.enrollments;
create policy enrollments_staff_insert on public.enrollments
for insert to authenticated
with check (private.current_profile_role() in ('academic_admin','admin','super_admin'));

drop policy if exists enrollments_staff_update on public.enrollments;
create policy enrollments_staff_update on public.enrollments
for update to authenticated
using (private.current_profile_role() in ('academic_admin','admin','super_admin'))
with check (private.current_profile_role() in ('academic_admin','admin','super_admin'));

drop policy if exists lesson_progress_select_owner_or_staff on public.lesson_progress;
create policy lesson_progress_select_owner_or_staff on public.lesson_progress
for select to authenticated
using (
  user_id = (select auth.uid())
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
  or exists (select 1 from public.lessons l join public.courses c on c.id = l.course_id where l.id = lesson_progress.lesson_id and c.instructor_id = (select auth.uid()))
);

drop policy if exists lesson_progress_insert_owner_enrolled on public.lesson_progress;
create policy lesson_progress_insert_owner_enrolled on public.lesson_progress
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.enrollments e
    join public.lessons l on l.course_id = e.course_id
    where e.user_id = (select auth.uid()) and e.status = 'active' and l.id = lesson_progress.lesson_id
  )
);

drop policy if exists lesson_progress_update_owner_enrolled on public.lesson_progress;
create policy lesson_progress_update_owner_enrolled on public.lesson_progress
for update to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.enrollments e
    join public.lessons l on l.course_id = e.course_id
    where e.user_id = (select auth.uid()) and e.status = 'active' and l.id = lesson_progress.lesson_id
  )
);

drop policy if exists payments_select_owner_or_staff on public.payments;
create policy payments_select_owner_or_staff on public.payments
for select to authenticated
using (user_id = (select auth.uid()) or private.current_profile_role() in ('admin','super_admin'));

drop policy if exists payments_insert_owner_pending on public.payments;
create policy payments_insert_owner_pending on public.payments
for insert to authenticated
with check (user_id = (select auth.uid()) and status = 'pending');

drop policy if exists payments_staff_update on public.payments;
create policy payments_staff_update on public.payments
for update to authenticated
using (private.current_profile_role() in ('admin','super_admin'))
with check (private.current_profile_role() in ('admin','super_admin'));
