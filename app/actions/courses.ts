"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const authorRoles = ["instructor", "academic_admin", "admin", "super_admin"];
const notice = (value: string) => encodeURIComponent(value.slice(0, 180));
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function requireCourseAuthor() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || !authorRoles.includes(profile.role)) {
    redirect("/dashboard?error=" + notice("This workspace is available to instructors and academic staff."));
  }

  return { supabase, user, role: profile.role };
}

export async function createCourseAction(formData: FormData) {
  const { supabase, user } = await requireCourseAuthor();
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const level = String(formData.get("level") ?? "").trim();
  const durationRaw = String(formData.get("durationHours") ?? "").trim();
  const priceRaw = String(formData.get("price") ?? "0").trim();
  const durationHours = durationRaw ? Number(durationRaw) : null;
  const price = Number(priceRaw);

  if (title.length < 3 || title.length > 120 || description.length > 2000) {
    redirect("/instructor?error=" + notice("Course title must be 3–120 characters; description must be 2,000 characters or less."));
  }
  if ((durationHours !== null && (!Number.isInteger(durationHours) || durationHours < 1 || durationHours > 2000)) || !Number.isFinite(price) || price < 0 || price > 100000000) {
    redirect("/instructor?error=" + notice("Enter a valid course duration and non-negative price."));
  }

  const { data: course, error } = await supabase
    .from("courses")
    .insert({
      title,
      description: description || null,
      category: category || null,
      level: level || null,
      duration_hours: durationHours,
      price,
      currency: "NGN",
      learning_objectives: [],
      instructor_id: user.id,
      status: "draft",
    })
    .select("id")
    .single();

  if (error || !course) {
    redirect("/instructor?error=" + notice("The course could not be saved. Please check your details and try again."));
  }

  redirect("/instructor/courses/" + course.id);
}

export async function createLessonAction(formData: FormData) {
  const { supabase } = await requireCourseAuthor();
  const courseId = String(formData.get("courseId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const orderNumber = Number(formData.get("orderNumber") ?? 0);
  const lessonType = String(formData.get("lessonType") ?? "text");
  const videoUrl = String(formData.get("videoUrl") ?? "").trim();

  if (!uuidPattern.test(courseId)) redirect("/instructor");
  if (title.length < 2 || title.length > 160 || description.length > 1000 || content.length > 50000) {
    redirect("/instructor/courses/" + courseId + "?error=" + notice("Check the lesson title and text lengths."));
  }
  if (!Number.isInteger(orderNumber) || orderNumber < 1 || orderNumber > 1000 || !["text", "video"].includes(lessonType)) {
    redirect("/instructor/courses/" + courseId + "?error=" + notice("Check the lesson order and type."));
  }
  if (lessonType === "video" && !/^https:\/\//i.test(videoUrl)) {
    redirect("/instructor/courses/" + courseId + "?error=" + notice("A video lesson needs a secure https link."));
  }

  const { error } = await supabase.from("lessons").insert({
    course_id: courseId,
    title,
    description: description || null,
    content: content || null,
    order_number: orderNumber,
    lesson_type: lessonType,
    video_url: lessonType === "video" ? videoUrl : null,
    resource_links: [],
    status: "draft",
  });

  if (error) {
    redirect("/instructor/courses/" + courseId + "?error=" + notice("The lesson could not be saved. Check course ownership and try again."));
  }

  redirect("/instructor/courses/" + courseId + "?notice=" + notice("Lesson saved as a draft."));
}

export async function submitCourseAction(formData: FormData) {
  const { supabase } = await requireCourseAuthor();
  const courseId = String(formData.get("courseId") ?? "");
  if (!uuidPattern.test(courseId)) redirect("/instructor");

  const { data, error } = await supabase
    .from("courses")
    .update({ status: "submitted" })
    .eq("id", courseId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    redirect("/instructor/courses/" + courseId + "?error=" + notice("This course could not be submitted. Ensure it is your draft and try again."));
  }

  redirect("/instructor/courses/" + courseId + "?notice=" + notice("Course submitted for academic review."));
}

export async function updateLessonAction(formData: FormData) {
  const { supabase } = await requireCourseAuthor();
  const courseId = String(formData.get("courseId") ?? "");
  const lessonId = String(formData.get("lessonId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const orderNumber = Number(formData.get("orderNumber") ?? 0);
  const lessonType = String(formData.get("lessonType") ?? "text");
  const videoUrl = String(formData.get("videoUrl") ?? "").trim();

  if (!uuidPattern.test(courseId) || !uuidPattern.test(lessonId)) redirect("/instructor");
  if (title.length < 2 || title.length > 160 || description.length > 1000 || content.length > 50000) {
    redirect("/instructor/courses/" + courseId + "?error=" + notice("Check the lesson title and text lengths."));
  }
  if (!Number.isInteger(orderNumber) || orderNumber < 1 || orderNumber > 1000 || !["text", "video"].includes(lessonType)) {
    redirect("/instructor/courses/" + courseId + "?error=" + notice("Check the lesson order and type."));
  }
  if (lessonType === "video" && !/^https:\/\//i.test(videoUrl)) {
    redirect("/instructor/courses/" + courseId + "?error=" + notice("A video lesson needs a secure https link."));
  }

  const { data, error } = await supabase.from("lessons").update({
    title,
    description: description || null,
    content: content || null,
    order_number: orderNumber,
    lesson_type: lessonType,
    video_url: lessonType === "video" ? videoUrl : null,
    status: "draft",
    updated_at: new Date().toISOString(),
  }).eq("id", lessonId).eq("course_id", courseId).select("id").maybeSingle();

  if (error || !data) {
    redirect("/instructor/courses/" + courseId + "?error=" + notice("Lesson could not be updated. Confirm the course is editable."));
  }

  redirect("/instructor/courses/" + courseId + "?notice=" + notice("Lesson updated and returned to draft review."));
}
