"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const staffRoles = ["academic_admin", "admin", "super_admin"];
const message = (value: string) => encodeURIComponent(value.slice(0, 180));
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;


async function requireSuperAdmin() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || profile.role !== "super_admin") redirect("/admin/assessments?error=" + message("Only the IPPN Super Admin has final approval authority."));
  return { supabase, user };
}

async function requireAcademicStaff() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || !staffRoles.includes(profile.role)) redirect("/dashboard");
  return { supabase, user };
}

export async function approveAssessmentAction(formData: FormData) {
  const { supabase, user } = await requireSuperAdmin();
  const assessmentId = String(formData.get("assessmentId") ?? "");
  if (!uuidPattern.test(assessmentId)) redirect("/admin/assessments");

  const { data, error } = await supabase.from("assessments")
    .update({ status: "approved", review_notes: null, reviewed_by: user.id, reviewed_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("id", assessmentId).eq("status", "submitted").select("id").maybeSingle();

  if (error || !data) redirect("/admin/assessments/" + assessmentId + "?error=" + message("Only a submitted assessment can be approved."));
  redirect("/admin/assessments/" + assessmentId + "?notice=" + message("Assessment approved. It can be published once its course is live."));
}

export async function returnAssessmentForRevisionAction(formData: FormData) {
  const { supabase, user } = await requireAcademicStaff();
  const assessmentId = String(formData.get("assessmentId") ?? "");
  const reviewNotes = String(formData.get("reviewNotes") ?? "").trim();
  if (!uuidPattern.test(assessmentId)) redirect("/admin/assessments");
  if (reviewNotes.length < 5 || reviewNotes.length > 2000) redirect("/admin/assessments/" + assessmentId + "?error=" + message("Please provide clear revision feedback (5–2,000 characters)."));

  const { data, error } = await supabase.from("assessments")
    .update({ status: "draft", review_notes: reviewNotes, reviewed_by: user.id, reviewed_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("id", assessmentId).in("status", ["submitted", "approved", "published"]).select("id").maybeSingle();

  if (error || !data) redirect("/admin/assessments/" + assessmentId + "?error=" + message("This assessment could not be returned for revision."));
  redirect("/admin/assessments/" + assessmentId + "?notice=" + message("Assessment returned to draft for revision."));
}

export async function publishAssessmentAction(formData: FormData) {
  const { supabase, user } = await requireSuperAdmin();
  const assessmentId = String(formData.get("assessmentId") ?? "");
  if (!uuidPattern.test(assessmentId)) redirect("/admin/assessments");

  const { data: assessment } = await supabase.from("assessments").select("id,course_id,status").eq("id", assessmentId).maybeSingle();
  if (!assessment || assessment.status !== "approved") redirect("/admin/assessments/" + assessmentId + "?error=" + message("Only an approved assessment can be published."));
  const { data: course } = await supabase.from("courses").select("id,status").eq("id", assessment.course_id).maybeSingle();
  if (!course || course.status !== "published") redirect("/admin/assessments/" + assessmentId + "?error=" + message("Publish the course before making its assessment available to learners."));

  const { data: questions, error: questionsError } = await supabase.from("assessment_questions")
    .select("id,question_type,options").eq("assessment_id", assessmentId);
  if (questionsError || !questions?.length) redirect("/admin/assessments/" + assessmentId + "?error=" + message("An assessment must contain at least one question."));

  const multipleChoiceIds = questions.filter((question) => question.question_type === "multiple_choice").map((question) => question.id);
  if (multipleChoiceIds.length) {
    const { data: keys } = await supabase.from("assessment_answer_keys").select("question_id,correct_answer").in("question_id", multipleChoiceIds);
    const keyMap = new Map((keys || []).map((key) => [key.question_id, key.correct_answer]));
    const missing = questions.some((question) => {
      if (question.question_type !== "multiple_choice") return false;
      const options = Array.isArray(question.options) ? question.options.filter((option): option is string => typeof option === "string") : [];
      const answer = keyMap.get(question.id);
      return !answer || !options.includes(answer);
    });
    if (missing) redirect("/admin/assessments/" + assessmentId + "?error=" + message("Every multiple-choice question must have a valid answer key before publication."));
  }

  const { data, error } = await supabase.from("assessments")
    .update({ status: "published", published_by: user.id, published_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("id", assessmentId).eq("status", "approved").select("id").maybeSingle();

  if (error || !data) redirect("/admin/assessments/" + assessmentId + "?error=" + message("Assessment publication failed."));
  redirect("/admin/assessments/" + assessmentId + "?notice=" + message("Assessment published for enrolled learners."));
}

export async function unpublishAssessmentAction(formData: FormData) {
  const { supabase } = await requireSuperAdmin();
  const assessmentId = String(formData.get("assessmentId") ?? "");
  if (!uuidPattern.test(assessmentId)) redirect("/admin/assessments");

  const { data, error } = await supabase.from("assessments")
    .update({ status: "approved", updated_at: new Date().toISOString() })
    .eq("id", assessmentId).eq("status", "published").select("id").maybeSingle();

  if (error || !data) redirect("/admin/assessments/" + assessmentId + "?error=" + message("Assessment could not be unpublished."));
  redirect("/admin/assessments/" + assessmentId + "?notice=" + message("Assessment unpublished and returned to approved status."));
}
