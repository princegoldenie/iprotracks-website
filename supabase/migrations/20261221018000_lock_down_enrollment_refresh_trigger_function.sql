-- Trigger-only helper: callers must not be able to invoke this SECURITY DEFINER
-- function directly through the public Data API.
revoke all on function public.refresh_enrollment_after_assessment_attempt()
  from public, anon, authenticated;
