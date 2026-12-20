"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const message = (value: string) => encodeURIComponent(value.slice(0, 180));
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function markLessonCompleteAction(formData: FormData) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const courseId = String(formData.get("courseId") ?? "");
  const lessonId = String(formData.get("lessonId") ?? "");
  if (!uuidPattern.test(courseId) || !uuidPattern.test(lessonId)) redirect("/dashboard");

  const { data: enrollment } = await supabase.from("enrollments")
    .select("id,status").eq("user_id", user.id).eq("course_id", courseId).maybeSingle();
  if (!enrollment || enrollment.status !== "active") redirect("/learning/" + courseId);

  const { data: lesson } = await supabase.from("lessons")
    .select("id,status").eq("id", lessonId).eq("course_id", courseId)
    .in("status", ["approved", "published"]).maybeSingle();
  if (!lesson) redirect("/learning/" + courseId + "?error=" + message("This lesson is not available in your enrolled course."));

  const { error } = await supabase.from("lesson_progress").upsert({
    user_id: user.id,
    lesson_id: lessonId,
    completed: true,
    completed_at: new Date().toISOString(),
  }, { onConflict: "user_id,lesson_id" });

  if (error) redirect("/learning/" + courseId + "/" + lessonId + "?error=" + message("Progress could not be saved. Please try again."));

  const { data: progress, error: progressError } = await supabase.rpc("update_course_progress", {
    target_course_id: courseId,
  });
  if (progressError) redirect("/learning/" + courseId + "/" + lessonId + "?error=" + message("Lesson is marked complete, but the course progress summary needs a refresh."));

  if (progress === 100) {
    redirect("/learning/" + courseId + "?notice=" + message("Congratulations! You have completed all published lessons in this course."));
  }

  const { data: lessons } = await supabase.from("lessons")
    .select("id,order_number").eq("course_id", courseId)
    .in("status", ["approved", "published"]).order("order_number", { ascending: true });
  const index = lessons?.findIndex((item) => item.id === lessonId) ?? -1;
  const nextLesson = index >= 0 ? lessons?.[index + 1] : null;

  if (nextLesson) {
    redirect("/learning/" + courseId + "/" + nextLesson.id + "?notice=" + message("Lesson completed. Continue to the next lesson."));
  }
  redirect("/learning/" + courseId + "?notice=" + message("Lesson completed. Your course progress has been updated."));
}
