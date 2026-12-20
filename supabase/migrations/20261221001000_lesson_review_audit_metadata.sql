-- Per-lesson academic review metadata and guard against instructor audit tampering.
alter table public.lessons add column if not exists review_notes text;
alter table public.lessons add column if not exists reviewed_by uuid references auth.users(id) on delete set null;
alter table public.lessons add column if not exists reviewed_at timestamptz;
create index if not exists lessons_reviewed_by_idx on public.lessons(reviewed_by);

create or replace function public.protect_lesson_review_audit()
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
      or new.reviewed_at is distinct from old.reviewed_at then
      raise exception 'Lesson review audit fields are managed by academic staff';
    end if;
  end if;

  return new;
end;
$function$;
revoke all on function public.protect_lesson_review_audit() from public, anon, authenticated;

drop trigger if exists protect_lesson_review_audit_trigger on public.lessons;
create trigger protect_lesson_review_audit_trigger
before update on public.lessons
for each row execute function public.protect_lesson_review_audit();