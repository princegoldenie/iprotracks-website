-- Enrollment and paid-course workflow with atomic payment verification and progress aggregation.

alter table public.payments
  alter column course_id set not null,
  alter column reference set not null;

do $$ begin
  if not exists (select 1 from pg_constraint where conname='payments_method_check' and conrelid='public.payments'::regclass) then
    alter table public.payments add constraint payments_method_check
      check (payment_method in ('bank_transfer','card','manual'));
  end if;
end $$;

create unique index if not exists payments_pending_user_course_unique
  on public.payments(user_id, course_id) where status = 'pending';

create or replace function private.is_enrolled_in_course(target_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.enrollments e
    where e.user_id = (select auth.uid())
      and e.course_id = target_course_id
      and e.status in ('active','completed')
  )
$function$;
revoke all on function private.is_enrolled_in_course(uuid) from public, anon;
grant execute on function private.is_enrolled_in_course(uuid) to authenticated;

drop policy if exists courses_select_published_or_owner_staff on public.courses;
create policy courses_select_published_or_owner_staff on public.courses
for select to authenticated
using (
  status = 'published'
  or instructor_id = (select auth.uid())
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
  or private.is_enrolled_in_course(id)
);

drop policy if exists lessons_select_published_or_owner_staff on public.lessons;
create policy lessons_select_published_or_owner_staff on public.lessons
for select to authenticated
using (
  (status in ('approved','published') and exists (select 1 from public.courses c where c.id = lessons.course_id and c.status = 'published'))
  or (status in ('approved','published') and private.is_enrolled_in_course(course_id))
  or exists (select 1 from public.courses c where c.id = lessons.course_id and c.instructor_id = (select auth.uid()))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
);

drop policy if exists enrollments_insert_self_free_course on public.enrollments;
create policy enrollments_insert_self_free_course on public.enrollments
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and status = 'active'
  and progress = 0
  and exists (
    select 1 from public.courses c
    where c.id = enrollments.course_id and c.status = 'published' and c.price = 0
  )
);

drop policy if exists payments_insert_owner_pending on public.payments;
create policy payments_insert_owner_pending on public.payments
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and status = 'pending'
  and payment_method = 'bank_transfer'
  and length(reference) >= 4
  and amount > 0
  and exists (
    select 1 from public.courses c
    where c.id = payments.course_id
      and c.status = 'published'
      and c.price = payments.amount
      and c.currency = payments.currency
      and c.price > 0
  )
  and not exists (
    select 1 from public.enrollments e
    where e.user_id = (select auth.uid()) and e.course_id = payments.course_id
  )
);

create or replace function public.approve_payment_and_enroll(target_payment_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  actor_id uuid := (select auth.uid());
  actor_role text;
  payment_row record;
  course_row record;
  enrollment_id uuid;
begin
  if actor_id is null then
    raise exception 'Not authenticated';
  end if;

  select p.role into actor_role from public.profiles p where p.id = actor_id;
  if actor_role not in ('admin','super_admin') then
    raise exception 'Only finance administrators can verify payments';
  end if;

  select pay.id, pay.user_id, pay.course_id, pay.status, pay.amount, pay.currency
    into payment_row
    from public.payments pay
    where pay.id = target_payment_id
    for update;

  if not found or payment_row.status <> 'pending' then
    raise exception 'Payment must be pending verification';
  end if;

  select c.id, c.status, c.price, c.currency
    into course_row
    from public.courses c
    where c.id = payment_row.course_id;

  if not found or course_row.status <> 'published'
    or course_row.price <> payment_row.amount
    or course_row.currency <> payment_row.currency then
    raise exception 'Course price or publication status no longer matches this payment';
  end if;

  update public.payments
    set status = 'approved', verified_by = actor_id, verified_at = now(), admin_note = null
    where id = target_payment_id;

  insert into public.enrollments (user_id, course_id, status, progress, updated_at)
    values (payment_row.user_id, payment_row.course_id, 'active', 0, now())
    on conflict (user_id, course_id) do nothing;

  select e.id into enrollment_id
    from public.enrollments e
    where e.user_id = payment_row.user_id and e.course_id = payment_row.course_id;

  return enrollment_id;
end;
$function$;
revoke all on function public.approve_payment_and_enroll(uuid) from public, anon;
grant execute on function public.approve_payment_and_enroll(uuid) to authenticated;

create or replace function public.update_course_progress(target_course_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare
  actor_id uuid := (select auth.uid());
  enrollment_row record;
  total_lessons integer;
  completed_lessons integer;
  computed_progress integer;
begin
  if actor_id is null then
    raise exception 'Not authenticated';
  end if;

  select e.id, e.status, e.progress
    into enrollment_row
    from public.enrollments e
    where e.user_id = actor_id and e.course_id = target_course_id
    for update;

  if not found or enrollment_row.status not in ('active','completed') then
    raise exception 'An active enrollment is required to update progress';
  end if;

  select count(*)::integer into total_lessons
    from public.lessons l
    where l.course_id = target_course_id and l.status in ('approved','published');

  select count(*)::integer into completed_lessons
    from public.lesson_progress lp
    join public.lessons l on l.id = lp.lesson_id
    where lp.user_id = actor_id
      and l.course_id = target_course_id
      and l.status in ('approved','published')
      and lp.completed = true;

  if total_lessons = 0 then
    computed_progress := 0;
  else
    computed_progress := floor((completed_lessons::numeric * 100) / total_lessons)::integer;
  end if;

  update public.enrollments
    set progress = computed_progress,
        status = case when computed_progress = 100 and total_lessons > 0 then 'completed' else 'active' end,
        updated_at = now()
    where user_id = actor_id and course_id = target_course_id;

  return computed_progress;
end;
$function$;
revoke all on function public.update_course_progress(uuid) from public, anon;
grant execute on function public.update_course_progress(uuid) to authenticated;
