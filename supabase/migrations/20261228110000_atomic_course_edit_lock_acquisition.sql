create or replace function public.acquire_course_edit_lock(target_course_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare actor uuid := auth.uid(); actor_role text; lockrow public.course_edit_locks%rowtype;
begin
 if actor is null then return jsonb_build_object('ok',false,'message','Please sign in.'); end if;
 select role into actor_role from public.profiles where id=actor and access_active is distinct from false;
 if actor_role is null or actor_role not in ('instructor','instructional_designer','academic_admin','admin','super_admin') then return jsonb_build_object('ok',false,'message','You are not authorized to edit courses.'); end if;
 if not exists(select 1 from public.courses c where c.id=target_course_id and (c.instructor_id=actor or actor_role in ('academic_admin','admin','super_admin'))) then return jsonb_build_object('ok',false,'message','You are not authorized to edit this course.'); end if;
 insert into public.course_edit_locks(course_id,editor_id,acquired_at,last_heartbeat_at,expires_at) values(target_course_id,actor,now(),now(),now()+interval '2 minutes')
 on conflict(course_id) do update set editor_id=excluded.editor_id,acquired_at=excluded.acquired_at,last_heartbeat_at=excluded.last_heartbeat_at,expires_at=excluded.expires_at
 where public.course_edit_locks.expires_at <= now() or public.course_edit_locks.editor_id=actor
 returning * into lockrow;
 if lockrow.course_id is not null then return jsonb_build_object('ok',true,'expires_at',lockrow.expires_at); end if;
 select * into lockrow from public.course_edit_locks where course_id=target_course_id;
 return jsonb_build_object('ok',false,'holder_id',lockrow.editor_id,'expires_at',lockrow.expires_at,'message','This course is currently being edited by another staff member.');
end; $$;
revoke all on function public.acquire_course_edit_lock(uuid) from public, anon;
grant execute on function public.acquire_course_edit_lock(uuid) to authenticated;
