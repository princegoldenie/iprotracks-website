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

  const { data: course } = await supabase.from("courses").select("id,price").eq("id", courseId).maybeSingle();\n  if (!course) redirect("/dashboard");\n  const isPaidCourse = Number(course.price ?? 0) > 0;\n\n  const { data: enrollment } = await supabase.from("enrollments")
    .select("id,status").eq("user_id", user.id).eq("course_id", courseId).maybeSingle();
  if (!enrollment || enrollment.status !== "active") redirect("/learning/" + courseId);

  const { data: lesson } = await supabase.from("lessons")
    .select("id,status,module_id,order_number").eq("id", lessonId).eq("course_id", courseId)
    .in("status", ["approved", "published"]).maybeSingle();
  if (!lesson) redirect("/learning/" + courseId + "?error=" + message("This lesson is not available in your enrolled course."));

  // Use the verified lesson row above for module sequencing; do not let a second
  // failed lookup silently skip prerequisite checks.
  const lessonDetails = lesson;
  if (lessonDetails.module_id) {
    const { data: earlierLessons, error: earlierLessonsError } = await supabase.from("lessons")
      .select("id").eq("course_id", courseId).eq("module_id", lessonDetails.module_id)
      .in("status", ["approved", "published"]).lt("order_number", lessonDetails.order_number);
    const earlierLessonIds = (earlierLessons || []).map((item) => item.id);
    const { data: earlierProgress, error: earlierProgressError } = earlierLessonIds.length
      ? await supabase.from("lesson_progress").select("lesson_id,completed").eq("user_id", user.id).in("lesson_id", earlierLessonIds)
      : { data: [], error: null };
    if (earlierLessonsError || earlierProgressError || earlierLessonIds.some((id) => !(earlierProgress || []).some((row) => row.lesson_id === id && row.completed))) {
      redirect("/learning/" + courseId + "?error=" + message("Complete earlier lessons in this module before marking this lesson complete."));
    }
    const { data: modules, error: modulesError } = await supabase.from("course_modules").select("id,order_number")
      .eq("course_id", courseId).order("order_number", { ascending: true });
    if (modulesError || !modules?.length || !modules.some((item) => item.id === lessonDetails.module_id)) {
      redirect("/learning/" + courseId + "?error=" + message("Module sequence could not be verified. Please try again."));
    }
    const moduleIndex = modules.findIndex((item) => item.id === lessonDetails.module_id);
    if (moduleIndex > 0) {
      const priorModuleIds = (modules || []).slice(0, moduleIndex).map((item) => item.id);
      const { data: priorLessons, error: priorLessonsError } = await supabase.from("lessons").select("id")
        .eq("course_id", courseId).in("module_id", priorModuleIds).in("status", ["approved", "published"]);
      if (priorLessonsError) redirect("/learning/" + courseId + "?error=" + message("Earlier module lesson records could not be verified."));
      const priorLessonIds = (priorLessons || []).map((item) => item.id);
      const { data: priorProgress, error: priorProgressError } = priorLessonIds.length
        ? await supabase.from("lesson_progress").select("lesson_id,completed").eq("user_id", user.id).in("lesson_id", priorLessonIds)
        : { data: [] };
      const lessonsComplete = !priorProgressError && priorLessonIds.every((id) => (priorProgress || []).some((row) => row.lesson_id === id && row.completed));
      const { data: priorAssessments, error: priorAssessmentsError } = await supabase.from("assessments").select("id")
        .eq("course_id", courseId).eq("status", "published").in("module_id", priorModuleIds);
      if (priorAssessmentsError) redirect("/learning/" + courseId + "?error=" + message("Earlier module assessment records could not be verified."));
      const priorAssessmentIds = (priorAssessments || []).map((item) => item.id);
      const { data: priorAttempts, error: priorAttemptsError } = priorAssessmentIds.length
        ? await supabase.from("assessment_attempts").select("assessment_id,status").eq("user_id", user.id).in("assessment_id", priorAssessmentIds)
        : { data: [] };
      const assessmentsPassed = !priorAttemptsError && priorAssessmentIds.every((id) => (priorAttempts || []).some((row) => row.assessment_id === id && row.status === "passed"));
      if (!lessonsComplete || !assessmentsPassed) redirect("/learning/" + courseId + "?error=" + message("Complete all lessons and pass every published assessment in earlier modules before unlocking this module."));
    }
  }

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
