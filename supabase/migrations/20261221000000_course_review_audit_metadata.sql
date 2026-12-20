-- Course-review audit metadata and enforcement for instructor-side edits.
alter table public.courses add column if not exists review_notes text;
alter table public.courses add column if not exists reviewed_by uuid references auth.users(id) on delete set null;
alter table public.courses add column if not exists reviewed_at timestamptz;
alter table public.courses add column if not exists published_by uuid references auth.users(id) on delete set null;
alter table public.courses add column if not exists published_at timestamptz;

create index if not exists courses_reviewed_by_idx on public.courses(reviewed_by);
create index if not exists courses_published_by_idx on public.courses(published_by);

create or replace function public.protect_course_review_audit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  actor_role text;
begin
  select p.role into actor_role
  from public.profiles as p
  where p.id = (select auth.uid());

  if actor_role = 'instructor' then
    if new.review_notes is distinct from old.review_notes
      or new.reviewed_by is distinct from old.reviewed_by
      or new.reviewed_at is distinct from old.reviewed_at
      or new.published_by is distinct from old.published_by
      or new.published_at is distinct from old.published_at then
      raise exception 'Course review audit fields are managed by academic staff';
    end if;
  end if;

  return new;
end;
$function$;

revoke all on function public.protect_course_review_audit() from public, anon, authenticated;

drop trigger if exists protect_course_review_audit_trigger on public.courses;
create trigger protect_course_review_audit_trigger
before update on public.courses
for each row execute function public.protect_course_review_audit();