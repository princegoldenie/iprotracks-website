-- Instructional Designer role: author-only permissions, with academic review kept separate.
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role = any (array[
    'student'::text,
    'instructor'::text,
    'instructional_designer'::text,
    'academic_admin'::text,
    'admin'::text,
    'super_admin'::text
  ]));

-- Extend existing instructor-owned authoring policies to the new role without
-- granting academic review, publishing, finance, or platform administration.
do $migration$
declare
  policy_row record;
  using_expression text;
  check_expression text;
  create_statement text;
begin
  for policy_row in
    select *
    from pg_policies
    where schemaname = 'public'
      and tablename = any (array[
        'courses',
        'course_modules',
        'lessons',
        'assessments',
        'assessment_questions',
        'assessment_answer_keys'
      ])
  loop
    using_expression := policy_row.qual;
    check_expression := policy_row.with_check;

    if using_expression is not null then
      using_expression := replace(
        using_expression,
        'private.current_profile_role() = ''instructor''::text',
        'private.current_profile_role() = ANY (ARRAY[''instructor''::text, ''instructional_designer''::text])'
      );
    end if;

    if check_expression is not null then
      check_expression := replace(
        check_expression,
        'private.current_profile_role() = ''instructor''::text',
        'private.current_profile_role() = ANY (ARRAY[''instructor''::text, ''instructional_designer''::text])'
      );
    end if;

    execute format(
      'drop policy %I on %I.%I',
      policy_row.policyname,
      policy_row.schemaname,
      policy_row.tablename
    );

    create_statement := format(
      'create policy %I on %I.%I as %s for %s to %s',
      policy_row.policyname,
      policy_row.schemaname,
      policy_row.tablename,
      lower(policy_row.permissive),
      policy_row.cmd,
      array_to_string(policy_row.roles, ', ')
    );

    if using_expression is not null then
      create_statement := create_statement || ' using (' || using_expression || ')';
    end if;

    if check_expression is not null then
      create_statement := create_statement || ' with check (' || check_expression || ')';
    end if;

    execute create_statement;
  end loop;
end;
$migration$;

-- Instructional Designers, like instructors, cannot alter academic review metadata.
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

  if actor_role in ('instructor', 'instructional_designer') then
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

  if actor_role in ('instructor', 'instructional_designer') then
    if new.review_notes is distinct from old.review_notes
      or new.reviewed_by is distinct from old.reviewed_by
      or new.reviewed_at is distinct from old.reviewed_at then
      raise exception 'Lesson review audit fields are managed by academic staff';
    end if;
  end if;

  return new;
end;
$function$;
