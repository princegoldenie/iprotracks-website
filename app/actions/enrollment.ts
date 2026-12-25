"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const message = (value: string) => encodeURIComponent(value.slice(0, 180));
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function requireLearner() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  return { supabase, user };
}

export async function enrollFreeCourseAction(formData: FormData) {
  const { supabase, user } = await requireLearner();
  const courseId = String(formData.get("courseId") ?? "");
  if (!uuidPattern.test(courseId)) redirect("/courses");

  const { data: course, error: courseError } = await supabase.from("courses")
    .select("id,price,status").eq("id", courseId).eq("status", "published").maybeSingle();
  if (courseError || !course || course.price !== 0) {
    redirect("/courses/" + courseId + "?error=" + message("This course is not available for free enrollment."));
  }

  const { data: existing, error: existingError } = await supabase.from("enrollments")
    .select("id,status").eq("user_id", user.id).eq("course_id", courseId).maybeSingle();
  if (existingError) redirect("/courses/" + courseId + "?error=" + message("Your enrollment status could not be verified. Please try again."));
  if (existing && ["active", "completed"].includes(existing.status)) {
    redirect("/learning/" + courseId);
  }

  const { error } = await supabase.from("enrollments").insert({
    user_id: user.id,
    course_id: courseId,
    status: "active",
    progress: 0,
  });

  if (error) {
    redirect("/courses/" + courseId + "?error=" + message("Enrollment could not be completed. Please refresh and try again."));
  }

  redirect("/learning/" + courseId + "?notice=" + message("You are enrolled. Your learning journey starts now."));
}

export async function submitCoursePaymentAction(formData: FormData) {
  const { supabase, user } = await requireLearner();
  const courseId = String(formData.get("courseId") ?? "");
  const reference = String(formData.get("reference") ?? "").trim();
  if (!uuidPattern.test(courseId)) redirect("/courses");
  if (reference.length < 4 || reference.length > 150) {
    redirect("/courses/" + courseId + "?error=" + message("Enter a valid transfer reference (4–150 characters)."));
  }

  const { data: course, error: courseError } = await supabase.from("courses")
    .select("id,price,currency,status").eq("id", courseId).eq("status", "published").maybeSingle();
  if (courseError || !course || !Number.isFinite(Number(course.price)) || Number(course.price) <= 0) {
    redirect("/courses/" + courseId + "?error=" + message("This course is not available for paid enrollment."));
  }

  const { data: enrollment, error: enrollmentError } = await supabase.from("enrollments")
    .select("id,status").eq("user_id", user.id).eq("course_id", courseId).maybeSingle();
  if (enrollmentError) redirect("/courses/" + courseId + "?error=" + message("Your enrollment status could not be verified. Please try again."));
  if (enrollment && ["active", "completed"].includes(enrollment.status)) redirect("/learning/" + courseId);

  const { data: pending, error: pendingError } = await supabase.from("payments")
    .select("id,status").eq("user_id", user.id).eq("course_id", courseId).eq("status", "pending").maybeSingle();
  if (pendingError) redirect("/courses/" + courseId + "?error=" + message("Existing payment requests could not be verified. Please try again."));
  if (pending) {
    redirect("/courses/" + courseId + "?notice=" + message("A payment request is already awaiting verification."));
  }

  const { error } = await supabase.from("payments").insert({
    user_id: user.id,
    course_id: courseId,
    full_name: user.user_metadata?.full_name || user.email || null,
    amount: course.price,
    currency: course.currency,
    payment_method: "bank_transfer",
    reference,
    status: "pending",
  });

  if (error) {
    redirect("/courses/" + courseId + "?error=" + message("Payment reference could not be submitted. Check the reference and try again."));
  }

  redirect("/courses/" + courseId + "?notice=" + message("Payment reference submitted. Your enrollment will unlock after admin verification."));
}
