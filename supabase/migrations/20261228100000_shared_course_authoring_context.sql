create table if not exists public.course_authoring_context (
 course_id uuid primary key references public.courses(id) on delete cascade,
 shared_context text not null default '',
 updated_by uuid not null references public.profiles(id),
 updated_at timestamptz not null default now()
);
alter table public.course_authoring_context enable row level security;
grant select, insert, update on public.course_authoring_context to authenticated;
create policy "Relevant course staff can read shared authoring context" on public.course_authoring_context for select to authenticated using (
 exists(select 1 from public.profiles p where p.id=auth.uid() and p.access_active is distinct from false and p.role in ('instructor','instructional_designer','academic_admin','admin','super_admin'))
 and exists(select 1 from public.courses c where c.id=course_id and (c.instructor_id=auth.uid() or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('academic_admin','admin','super_admin'))))
);
create policy "Relevant course staff can insert shared authoring context" on public.course_authoring_context for insert to authenticated with check (
 updated_by=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.access_active is distinct from false and p.role in ('instructor','instructional_designer','academic_admin','admin','super_admin'))
 and exists(select 1 from public.courses c where c.id=course_id and (c.instructor_id=auth.uid() or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('academic_admin','admin','super_admin'))))
);
create policy "Relevant course staff can update shared authoring context" on public.course_authoring_context for update to authenticated using (
 exists(select 1 from public.profiles p where p.id=auth.uid() and p.access_active is distinct from false and p.role in ('instructor','instructional_designer','academic_admin','admin','super_admin'))
 and exists(select 1 from public.courses c where c.id=course_id and (c.instructor_id=auth.uid() or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('academic_admin','admin','super_admin'))))
) with check (updated_by=auth.uid());
alter publication supabase_realtime add table public.course_authoring_context;
