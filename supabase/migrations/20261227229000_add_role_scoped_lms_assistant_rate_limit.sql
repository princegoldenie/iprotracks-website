create table if not exists public.lms_assistant_usage (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
create index if not exists lms_assistant_usage_user_time_idx on public.lms_assistant_usage(user_id,created_at desc);
alter table public.lms_assistant_usage enable row level security;
revoke all privileges on table public.lms_assistant_usage from anon,authenticated,public;
create or replace function public.consume_lms_assistant_quota()
returns text
language plpgsql
security definer
set search_path to ''
as $function$
declare
 actor_id uuid := (select auth.uid());
 minute_count integer;
 hour_count integer;
begin
 if actor_id is null then raise exception 'Not authenticated'; end if;
 perform 1 from public.profiles p where p.id=actor_id for update;
 if not found then raise exception 'Account role could not be verified'; end if;
 select count(*)::integer into minute_count from public.lms_assistant_usage u where u.user_id=actor_id and u.created_at>=now()-interval '1 minute';
 select count(*)::integer into hour_count from public.lms_assistant_usage u where u.user_id=actor_id and u.created_at>=now()-interval '1 hour';
 if minute_count>=6 or hour_count>=20 then return 'rate_limited'; end if;
 insert into public.lms_assistant_usage(user_id) values(actor_id);
 return 'allowed';
end;
$function$;
revoke execute on function public.consume_lms_assistant_quota() from public,anon;
grant execute on function public.consume_lms_assistant_quota() to authenticated;
