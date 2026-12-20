-- The old mirror table is intentionally retired from application API access.
-- RLS remains enabled and an explicit deny policy documents the restriction.
drop policy if exists users_deny_api_access on public.users;
create policy users_deny_api_access on public.users
for all to anon, authenticated
using (false)
with check (false);