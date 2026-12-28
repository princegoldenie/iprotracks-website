"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const notice = (value: string) => encodeURIComponent(value.slice(0, 180));

export async function saveSharedCourseContextAction(formData: FormData) {
  const courseId = String(formData.get("courseId") ?? "");
  const sharedContext = String(formData.get("sharedContext") ?? "").trim();
  if (!uuidPattern.test(courseId) || sharedContext.length > 12000) redirect("/instructor");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role,access_active").eq("id", user.id).maybeSingle();
  if (!profile || profile.access_active === false || !["instructor","instructional_designer","academic_admin","admin","super_admin"].includes(profile.role)) redirect("/dashboard");
  const { data: course } = await supabase.from("courses").select("id,instructor_id").eq("id",courseId).maybeSingle();
  if (!course || (course.instructor_id !== user.id && !["academic_admin","admin","super_admin"].includes(profile.role))) redirect("/instructor");
  const { data: lock } = await supabase.from("course_edit_locks").select("editor_id,expires_at").eq("course_id",courseId).maybeSingle();
  if (!lock || lock.editor_id !== user.id || new Date(lock.expires_at).getTime() <= Date.now()) redirect("/instructor/courses/"+courseId+"?error="+notice("Acquire the course editing lock before saving shared authoring notes."));
  const { data: existing } = await supabase.from("course_authoring_context").select("course_id").eq("course_id",courseId).maybeSingle();
  const payload = { course_id: courseId, shared_context: sharedContext, updated_by: user.id, updated_at: new Date().toISOString() };
  const { error } = existing
    ? await supabase.from("course_authoring_context").update(payload).eq("course_id",courseId)
    : await supabase.from("course_authoring_context").insert(payload);
  if (error) redirect("/instructor/courses/"+courseId+"?error="+notice("Shared authoring notes could not be saved."));
  redirect("/instructor/courses/"+courseId+"?notice="+notice("Shared course authoring context saved for relevant staff."));
}
