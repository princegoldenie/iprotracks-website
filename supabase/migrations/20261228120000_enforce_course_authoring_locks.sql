create or replace function public.enforce_course_authoring_lock()
returns trigger language plpgsql security definer set search_path=public as $$
declare target_course uuid; target_assessment uuid; target_question uuid;
begin
 if tg_table_name='courses' then target_course := case when tg_op='DELETE' then old.id else new.id end;
 elsif tg_table_name in ('course_modules','lessons','assessments') then target_course := case when tg_op='DELETE' then old.course_id else new.course_id end;
 elsif tg_table_name='assessment_questions' then target_assessment := case when tg_op='DELETE' then old.assessment_id else new.assessment_id end; select course_id into target_course from public.assessments where id=target_assessment;
 elsif tg_table_name='assessment_answer_keys' then target_question := case when tg_op='DELETE' then old.question_id else new.question_id end; select a.course_id into target_course from public.assessment_questions q join public.assessments a on a.id=q.assessment_id where q.id=target_question;
 end if;
 if target_course is null or auth.uid() is null then raise exception 'Course editing requires an authenticated active editing lock.'; end if;
 if not exists(select 1 from public.course_edit_locks l where l.course_id=target_course and l.editor_id=auth.uid() and l.expires_at>now()) then raise exception 'This course is locked by another staff member or your editing lock has expired. Acquire the course editing lock before saving.'; end if;
 if tg_op='DELETE' then return old; else return new; end if;
end;
$;
revoke all on function public.enforce_course_authoring_lock() from public, anon, authenticated;
drop trigger if exists courses_authoring_lock_guard on public.courses;
create trigger courses_authoring_lock_guard before update of title,description,category,level,duration_hours,price,learning_objectives or delete on public.courses for each row execute function public.enforce_course_authoring_lock();
drop trigger if exists course_modules_authoring_lock_guard on public.course_modules;
create trigger course_modules_authoring_lock_guard before insert or delete or update of course_id,title,description,order_number on public.course_modules for each row execute function public.enforce_course_authoring_lock();
drop trigger if exists lessons_authoring_lock_guard on public.lessons;
create trigger lessons_authoring_lock_guard before insert or delete or update of course_id,module_id,title,description,content,order_number,lesson_type,video_url,resource_links on public.lessons for each row execute function public.enforce_course_authoring_lock();
drop trigger if exists assessments_authoring_lock_guard on public.assessments;
create trigger assessments_authoring_lock_guard before insert or delete or update of course_id,module_id,assessment_type,title,description,passing_score,attempts_allowed on public.assessments for each row execute function public.enforce_course_authoring_lock();
drop trigger if exists assessment_questions_authoring_lock_guard on public.assessment_questions;
create trigger assessment_questions_authoring_lock_guard before insert or delete or update of assessment_id,prompt,question_type,options,points,order_number on public.assessment_questions for each row execute function public.enforce_course_authoring_lock();
drop trigger if exists assessment_answer_keys_authoring_lock_guard on public.assessment_answer_keys;
create trigger assessment_answer_keys_authoring_lock_guard before insert or delete or update of question_id,correct_answer,explanation on public.assessment_answer_keys for each row execute function public.enforce_course_authoring_lock();
