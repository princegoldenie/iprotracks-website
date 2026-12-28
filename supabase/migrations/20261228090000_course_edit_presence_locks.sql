create table if not exists public.course_edit_locks (
 course_id uuid primary key references public.courses(id) on delete cascade,
 editor_id uuid not null references public.profiles(id) on delete cascade,
 acquired_at timestamptz not null default now(),
 last_heartbeat_at timestamptz not null default now(),
 expires_at timestamptz not null default (now() + interval '2 minutes')
);
alter table public.course_edit_locks enable row level security;
grant select, insert, update, delete on public.course_edit_locks to authenticated;
create policy "Authorized course collaborators can view active locks" on public.course_edit_locks for select to authenticated using (exists (select 1 from public.profiles p where p.id=auth.uid() and p.access_active is distinct from false and p.role in ('academic_admin','admin','super_admin','instructor','instructional_designer')) and exists (select 1 from public.courses c where c.id=course_id and (c.instructor_id=auth.uid() or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('academic_admin','admin','super_admin')))));
create policy "Authorized course authors can acquire locks" on public.course_edit_locks for insert to authenticated with check (editor_id=auth.uid() and exists (select 1 from public.profiles p where p.id=auth.uid() and p.access_active is distinct from false and p.role in ('academic_admin','admin','super_admin','instructor','instructional_designer')) and exists (select 1 from public.courses c where c.id=course_id and (c.instructor_id=auth.uid() or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('academic_admin','admin','super_admin')))));
create policy "Editors can heartbeat own locks" on public.course_edit_locks for update to authenticated using (editor_id=auth.uid()) with check (editor_id=auth.uid());
create policy "Editors and super admins can release locks" on public.course_edit_locks for delete to authenticated using (editor_id=auth.uid() or expires_at <= now() or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='super_admin' and p.access_active is distinct from false));
alter publication supabase_realtime add table public.course_edit_locks;