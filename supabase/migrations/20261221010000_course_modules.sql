-- Add first-class course modules for lesson grouping and AI course outlines.
create table if not exists public.course_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null check (length(trim(title)) between 2 and 180),
  description text,
  order_number integer not null check (order_number between 1 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(course_id,order_number)
);

alter table public.lessons add column if not exists module_id uuid references public.course_modules(id) on delete set null;
create index if not exists course_modules_course_order_idx on public.course_modules(course_id,order_number);
create index if not exists lessons_module_order_idx on public.lessons(module_id,order_number);

alter table public.course_modules enable row level security;

drop policy if exists course_modules_select_published_or_owner_staff on public.course_modules;
create policy course_modules_select_published_or_owner_staff on public.course_modules
for select to anon,authenticated
using (
  exists(select 1 from public.courses c where c.id=course_modules.course_id and c.status='published')
  or (auth.uid() is not null and exists(select 1 from public.courses c where c.id=course_modules.course_id and c.instructor_id=(select auth.uid())))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
  or private.is_enrolled_in_course(course_modules.course_id)
);

drop policy if exists course_modules_insert_author_or_staff on public.course_modules;
create policy course_modules_insert_author_or_staff on public.course_modules
for insert to authenticated
with check (
  (private.current_profile_role()='instructor' and exists(select 1 from public.courses c where c.id=course_modules.course_id and c.instructor_id=(select auth.uid()) and c.status='draft'))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
);

drop policy if exists course_modules_update_author_or_staff on public.course_modules;
create policy course_modules_update_author_or_staff on public.course_modules
for update to authenticated
using (
  (private.current_profile_role()='instructor' and exists(select 1 from public.courses c where c.id=course_modules.course_id and c.instructor_id=(select auth.uid()) and c.status='draft'))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
)
with check (
  (private.current_profile_role()='instructor' and exists(select 1 from public.courses c where c.id=course_modules.course_id and c.instructor_id=(select auth.uid()) and c.status='draft'))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
);

drop policy if exists course_modules_delete_author_or_staff on public.course_modules;
create policy course_modules_delete_author_or_staff on public.course_modules
for delete to authenticated
using (
  (private.current_profile_role()='instructor' and exists(select 1 from public.courses c where c.id=course_modules.course_id and c.instructor_id=(select auth.uid()) and c.status='draft'))
  or private.current_profile_role() in ('academic_admin','admin','super_admin')
);

grant select on public.course_modules to anon,authenticated;
grant insert,update,delete on public.course_modules to authenticated;