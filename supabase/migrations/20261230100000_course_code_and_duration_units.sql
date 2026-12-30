alter table public.courses
  add column if not exists course_code text,
  add column if not exists duration_value numeric(8,2),
  add column if not exists duration_unit text not null default 'hours';

update public.courses
set duration_value = duration_hours,
    duration_unit = 'hours'
where duration_value is null and duration_hours is not null;

alter table public.courses
  drop constraint if exists courses_duration_unit_check;
alter table public.courses
  add constraint courses_duration_unit_check
  check (duration_unit in ('hours','days','weeks'));

alter table public.courses
  drop constraint if exists courses_duration_value_check;
alter table public.courses
  add constraint courses_duration_value_check
  check (duration_value is null or duration_value > 0);

create unique index if not exists courses_course_code_unique
  on public.courses (upper(trim(course_code)))
  where course_code is not null and trim(course_code) <> '';
