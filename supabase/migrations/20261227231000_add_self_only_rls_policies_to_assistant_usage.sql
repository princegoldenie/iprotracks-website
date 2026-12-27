drop policy if exists lms_assistant_usage_owner_select on public.lms_assistant_usage;
create policy lms_assistant_usage_owner_select on public.lms_assistant_usage for select to authenticated
using (user_id=(select auth.uid()));
drop policy if exists lms_assistant_usage_owner_insert on public.lms_assistant_usage;
create policy lms_assistant_usage_owner_insert on public.lms_assistant_usage for insert to authenticated
with check (user_id=(select auth.uid()));
