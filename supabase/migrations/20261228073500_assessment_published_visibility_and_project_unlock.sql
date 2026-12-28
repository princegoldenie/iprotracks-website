-- Assessment learner-access hardening and project prerequisites.
-- Learner-facing submission RPCs require published assessments; approved-but-unpublished
-- assessments remain staff-only. Accepted practical projects satisfy later module gates.

DO $$
DECLARE
  f text;
BEGIN
  f := pg_get_functiondef('public.submit_assessment_attempt(uuid,jsonb)'::regprocedure);
  f := replace(f, 'assessment_row.status not in (''approved'',''published'')', 'assessment_row.status <> ''published''');
  f := replace(f, 'pa.status in (''approved'',''published'')', 'pa.status = ''published''');
  f := replace(f, 'ma.status in (''approved'',''published'')', 'ma.status = ''published''');
  EXECUTE f;

  f := pg_get_functiondef('public.submit_project_submission(uuid,text,text,bigint,numeric,text,jsonb,numeric,text)'::regprocedure);
  f := replace(f, 'assessment_row.status not in (''approved'',''published'')', 'assessment_row.status <> ''published''');
  EXECUTE f;

  f := pg_get_functiondef('private.can_submit_project_assessment(uuid,uuid)'::regprocedure);
  f := replace(f, 'a.status in (''approved'',''published'')', 'a.status = ''published''');
  f := replace(f, 'pa.status in (''approved'',''published'')', 'pa.status = ''published''');
  f := replace(f, 'ma.status in (''approved'',''published'')', 'ma.status = ''published''');
  f := replace(f,
    'and not exists(select 1 from public.assessment_attempts pat where pat.assessment_id=pa.id and pat.user_id=actor_id and pat.status=''passed'')) then return false; end if;',
    'and not exists(select 1 from public.assessment_attempts pat where pat.assessment_id=pa.id and pat.user_id=actor_id and pat.status=''passed'')' || chr(10) ||
    '   and not exists(select 1 from public.project_submissions psp where psp.assessment_id=pa.id and psp.user_id=actor_id and psp.status=''accepted'' and psp.final_score>=pa.passing_score)) then return false; end if;'
  );
  f := replace(f,
    'and not exists(select 1 from public.assessment_attempts mat where mat.assessment_id=ma.id and mat.user_id=actor_id and mat.status=''passed'')) then return false; end if;',
    'and not exists(select 1 from public.assessment_attempts mat where mat.assessment_id=ma.id and mat.user_id=actor_id and mat.status=''passed'')' || chr(10) ||
    '   and not exists(select 1 from public.project_submissions psm where psm.assessment_id=ma.id and psm.user_id=actor_id and psm.status=''accepted'' and psm.final_score>=ma.passing_score)) then return false; end if;'
  );
  EXECUTE f;

  f := pg_get_functiondef('public.update_course_progress(uuid)'::regprocedure);
  f := replace(f, 'a.status in (''approved'', ''published'')', 'a.status = ''published''');
  EXECUTE f;

  f := pg_get_functiondef('private.sync_project_grade_completion()'::regprocedure);
  f := replace(f, 'fa.status in (''approved'',''published'')', 'fa.status = ''published''');
  f := replace(f, 'a.status in (''approved'',''published'')', 'a.status = ''published''');
  EXECUTE f;
END $$;
