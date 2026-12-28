"use server";

import { createClient } from "@/lib/supabase/server";

const authorRoles = ["instructor", "instructional_designer", "academic_admin", "admin", "super_admin"];

async function authorized(courseId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, role: null, course: null };
  const { data: profile } = await supabase.from("profiles").select("role,access_active").eq("id", user.id).maybeSingle();
  if (!profile || profile.access_active === false || !authorRoles.includes(profile.role)) return { supabase, user: null, role: null, course: null };
  const { data: course } = await supabase.from("courses").select("id,instructor_id,status").eq("id", courseId).maybeSingle();
  if (!course || (course.instructor_id !== user.id && !["academic_admin","admin","super_admin"].includes(profile.role))) return { supabase, user: null, role: null, course: null };
  return { supabase, user, role: profile.role, course };
}

export async function acquireCourseEditLock(courseId: string) {
  const ctx = await authorized(courseId);
  if (!ctx.user || !ctx.course) return { ok: false, message: "You are not authorized to edit this course." };
  const { data, error } = await ctx.supabase.rpc("acquire_course_edit_lock", { target_course_id: courseId });
  if (error || !data || typeof data !== "object" || Array.isArray(data)) return { ok: false, message: "Could not establish the editing lock. Refresh and try again." };
  const result = data as { ok?: boolean; holder_id?: string; expires_at?: string; message?: string };
  if (!result.ok && result.holder_id) {
    const { data: holder } = await ctx.supabase.from("profiles").select("full_name").eq("id", result.holder_id).maybeSingle();
    return { ok: false, holder: holder?.full_name || "Another authorized staff member", expiresAt: result.expires_at, message: result.message || "This course is currently being edited by another staff member." };
  }
  return { ok: Boolean(result.ok), message: result.message };
}

export async function heartbeatCourseEditLock(courseId: string) {
  const ctx = await authorized(courseId);
  if (!ctx.user || !ctx.course) return { ok: false };
  const now = new Date();
  const { error } = await ctx.supabase.from("course_edit_locks").update({ last_heartbeat_at: now.toISOString(), expires_at: new Date(now.getTime()+120000).toISOString() }).eq("course_id", courseId).eq("editor_id", ctx.user.id);
  return { ok: !error };
}

export async function releaseCourseEditLock(courseId: string) {
  const ctx = await authorized(courseId);
  if (!ctx.user || !ctx.course) return { ok: false };
  const { error } = await ctx.supabase.from("course_edit_locks").delete().eq("course_id", courseId).eq("editor_id", ctx.user.id);
  return { ok: !error };
}

export async function overrideCourseEditLock(courseId: string) {
  const ctx = await authorized(courseId);
  if (!ctx.user || !ctx.course || ctx.role !== "super_admin") return { ok: false, message: "Only IPPN Super Admin can override an editing lock." };
  await ctx.supabase.from("course_edit_locks").delete().eq("course_id", courseId);
  const now = new Date();
  const { error } = await ctx.supabase.from("course_edit_locks").insert({ course_id: courseId, editor_id: ctx.user.id, acquired_at: now.toISOString(), last_heartbeat_at: now.toISOString(), expires_at: new Date(now.getTime()+120000).toISOString() });
  return { ok: !error, message: error ? "Could not take over this course lock." : "Editing control transferred to Super Admin." };
}
