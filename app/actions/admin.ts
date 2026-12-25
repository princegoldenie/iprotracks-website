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
  if (!profile || profile.role !== "super_admin") redirect("/admin?error=" + message("Only the IPPN Super Admin has final approval authority."));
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

export async function approveCourseAction(formData: FormData) {
  const { supabase, user } = await requireSuperAdmin();
  const courseId = String(formData.get("courseId") ?? "");
  if (!uuidPattern.test(courseId)) redirect("/admin");

  const { data, error } = await supabase.from("courses")
    .update({ status: "approved", review_notes: null, reviewed_by: user.id, reviewed_at: new Date().toISOString() })
    .eq("id", courseId).eq("status", "submitted").select("id").maybeSingle();

  if (error || !data) redirect("/admin/courses/" + courseId + "?error=" + message("Only a submitted course can be approved."));
  redirect("/admin/courses/" + courseId + "?notice=" + message("Course approved. Review all lessons before publishing."));
}

export async function returnCourseForRevisionAction(formData: FormData) {
  const { supabase, user } = await requireAcademicStaff();
  const courseId = String(formData.get("courseId") ?? "");
  const reviewNotes = String(formData.get("reviewNotes") ?? "").trim();
  if (!uuidPattern.test(courseId)) redirect("/admin");
  if (reviewNotes.length < 5 || reviewNotes.length > 2000) {
    redirect("/admin/courses/" + courseId + "?error=" + message("Please provide a clear revision note (5–2,000 characters)."));
  }

  const reviewedAt = new Date().toISOString();
  const { data, error } = await supabase.from("courses")
    .update({ status: "draft", review_notes: reviewNotes, reviewed_by: user.id, reviewed_at: reviewedAt })
    .eq("id", courseId).in("status", ["submitted", "approved", "published"])
    .select("id").maybeSingle();

  if (error || !data) redirect("/admin/courses/" + courseId + "?error=" + message("This course could not be returned for revision."));

  const { error: lessonsError } = await supabase.from("lessons")
    .update({ status: "draft", review_notes: reviewNotes, reviewed_by: user.id, reviewed_at: reviewedAt })
    .eq("course_id", courseId).in("status", ["submitted", "approved", "published"]);

  if (lessonsError) {
    redirect("/admin/courses/" + courseId + "?error=" + message("The course was withdrawn to draft, but lesson review states need a follow-up check."));
  }

  redirect("/admin/courses/" + courseId + "?notice=" + message("Course withdrawn from the catalog and returned to the instructor for revision."));
}

export async function publishCourseAction(formData: FormData) {
  const { supabase, user } = await requireSuperAdmin();
  const courseId = String(formData.get("courseId") ?? "");
  if (!uuidPattern.test(courseId)) redirect("/admin");

  const { data: lessons, error: lessonError } = await supabase.from("lessons")
    .select("id,status").eq("course_id", courseId);
  const { data: assessments, error: assessmentsError } = await supabase.from("assessments").select("id,status").eq("course_id",courseId);
  if (assessmentsError || (assessments||[]).some((assessment)=>!["approved","published"].includes(assessment.status))) {
    redirect("/admin/courses/" + courseId + "?error=" + message("Submit all course assessments for review and receive approval before publishing the course. Draft or submitted assessments are still pending academic review."));
  }
  if (lessonError || !lessons?.length || lessons.some((lesson) => !["approved", "published"].includes(lesson.status))) {
    redirect("/admin/courses/" + courseId + "?error=" + message("Publish is blocked until at least one lesson exists and every lesson is approved."));
  }

  const { data, error } = await supabase.from("courses")
    .update({ status: "published", published_by: user.id, published_at: new Date().toISOString() })
    .eq("id", courseId).eq("status", "approved").select("id").maybeSingle();

  if (error || !data) redirect("/admin/courses/" + courseId + "?error=" + message("Only an approved course can be published."));
  redirect("/admin/courses/" + courseId + "?notice=" + message("Course published to the public catalog."));
}

export async function unpublishCourseAction(formData: FormData) {
  const { supabase } = await requireSuperAdmin();
  const courseId = String(formData.get("courseId") ?? "");
  if (!uuidPattern.test(courseId)) redirect("/admin");

  const { data, error } = await supabase.from("courses")
    .update({ status: "approved" })
    .eq("id", courseId).eq("status", "published").select("id").maybeSingle();

  if (error || !data) redirect("/admin/courses/" + courseId + "?error=" + message("This course could not be unpublished."));
  redirect("/admin/courses/" + courseId + "?notice=" + message("Course unpublished and moved back to approved status."));
}

export async function approveLessonAction(formData: FormData) {
  const { supabase, user } = await requireAcademicStaff();
  const courseId = String(formData.get("courseId") ?? "");
  const lessonId = String(formData.get("lessonId") ?? "");
  if (!uuidPattern.test(courseId) || !uuidPattern.test(lessonId)) redirect("/admin");

  const { data, error } = await supabase.from("lessons")
    .update({ status: "approved", review_notes: null, reviewed_by: user.id, reviewed_at: new Date().toISOString() })
    .eq("id", lessonId).eq("course_id", courseId).in("status", ["draft", "submitted"])
    .select("id").maybeSingle();

  if (error || !data) redirect("/admin/courses/" + courseId + "?error=" + message("This lesson could not be approved."));
  redirect("/admin/courses/" + courseId + "?notice=" + message("Lesson approved. It can be made visible when the course is published."));
}

export async function returnLessonForRevisionAction(formData: FormData) {
  const { supabase, user } = await requireAcademicStaff();
  const courseId = String(formData.get("courseId") ?? "");
  const lessonId = String(formData.get("lessonId") ?? "");
  const reviewNotes = String(formData.get("reviewNotes") ?? "").trim();
  if (!uuidPattern.test(courseId) || !uuidPattern.test(lessonId)) redirect("/admin");
  if (reviewNotes.length < 5 || reviewNotes.length > 2000) {
    redirect("/admin/courses/" + courseId + "?error=" + message("Please provide a clear lesson revision note."));
  }

  const reviewedAt = new Date().toISOString();
  const { data, error } = await supabase.from("lessons")
    .update({ status: "draft", review_notes: reviewNotes, reviewed_by: user.id, reviewed_at: reviewedAt })
    .eq("id", lessonId).eq("course_id", courseId).in("status", ["submitted", "approved", "published"])
    .select("id").maybeSingle();

  if (error || !data) redirect("/admin/courses/" + courseId + "?error=" + message("This lesson could not be returned for revision."));

  const { data: course } = await supabase.from("courses").select("status").eq("id", courseId).maybeSingle();
  if (course && ["submitted", "approved", "published"].includes(course.status)) {
    const { error: courseError } = await supabase.from("courses")
      .update({ status: "draft", review_notes: reviewNotes, reviewed_by: user.id, reviewed_at: reviewedAt })
      .eq("id", courseId).eq("status", course.status);
    if (courseError) redirect("/admin/courses/" + courseId + "?error=" + message("Lesson returned, but the course withdrawal needs a follow-up check."));
  }

  redirect("/admin/courses/" + courseId + "?notice=" + message("Lesson returned to the instructor for revision. The course was moved to draft if it had already been approved or published."));
}

async function requireFinanceAdmin() {
  const context = await requireAcademicStaff();
  const { data: profile } = await context.supabase.from("profiles").select("role").eq("id", context.user.id).maybeSingle();
  if (!profile || profile.role !== "super_admin") redirect("/admin");
  return context;
}

export async function approvePaymentAction(formData: FormData) {
  const { supabase } = await requireFinanceAdmin();
  const paymentId = String(formData.get("paymentId") ?? "");
  if (!uuidPattern.test(paymentId)) redirect("/admin/payments");

  const { error } = await supabase.rpc("approve_payment_and_enroll", {
    target_payment_id: paymentId,
  });

  if (error) redirect("/admin/payments?error=" + message("Payment verification failed. Confirm the reference and current course price."));
  redirect("/admin/payments?notice=" + message("Payment verified and the learner has been enrolled."));
}

export async function rejectPaymentAction(formData: FormData) {
  const { supabase, user } = await requireFinanceAdmin();
  const paymentId = String(formData.get("paymentId") ?? "");
  const adminNote = String(formData.get("adminNote") ?? "").trim();
  if (!uuidPattern.test(paymentId)) redirect("/admin/payments");
  if (adminNote.length < 4 || adminNote.length > 2000) {
    redirect("/admin/payments?error=" + message("Provide a clear payment rejection reason."));
  }

  const { data, error } = await supabase.from("payments")
    .update({ status: "rejected", admin_note: adminNote, verified_by: user.id, verified_at: new Date().toISOString() })
    .eq("id", paymentId).eq("status", "pending").select("id").maybeSingle();

  if (error || !data) redirect("/admin/payments?error=" + message("This payment could not be rejected."));
  redirect("/admin/payments?notice=" + message("Payment request rejected and feedback saved."));
}

export async function approveAssessmentAction(formData: FormData) {
  const { supabase, user } = await requireSuperAdmin();
  const courseId = String(formData.get("courseId") ?? "");
  const assessmentId = String(formData.get("assessmentId") ?? "");
  if (!uuidPattern.test(courseId) || !uuidPattern.test(assessmentId)) redirect("/admin");
  const { data, error } = await supabase.from("assessments")
    .update({ status: "approved", review_notes: null, reviewed_by: user.id, reviewed_at: new Date().toISOString() })
    .eq("id", assessmentId).eq("course_id", courseId).eq("status", "submitted")
    .select("id").maybeSingle();
  if (error || !data) redirect("/admin/courses/" + courseId + "?error=" + message("Only a submitted assessment can be approved."));
  redirect("/admin/courses/" + courseId + "?notice=" + message("Assessment approved. It can be published after the course is live."));
}

export async function returnAssessmentForRevisionAction(formData: FormData) {
  const { supabase, user } = await requireAcademicStaff();
  const courseId = String(formData.get("courseId") ?? "");
  const assessmentId = String(formData.get("assessmentId") ?? "");
  const reviewNotes = String(formData.get("reviewNotes") ?? "").trim();
  if (!uuidPattern.test(courseId) || !uuidPattern.test(assessmentId)) redirect("/admin");
  if (reviewNotes.length < 5 || reviewNotes.length > 2000) redirect("/admin/courses/" + courseId + "?error=" + message("Provide clear assessment revision feedback."));
  const { data, error } = await supabase.from("assessments")
    .update({ status: "draft", review_notes: reviewNotes, reviewed_by: user.id, reviewed_at: new Date().toISOString() })
    .eq("id", assessmentId).eq("course_id", courseId).in("status", ["submitted","approved","published"])
    .select("id").maybeSingle();
  if (error || !data) redirect("/admin/courses/" + courseId + "?error=" + message("Assessment could not be returned for revision."));

  const {data:course}=await supabase.from("courses").select("status").eq("id",courseId).maybeSingle();
  if(course&&["submitted","approved"].includes(course.status)){
    const {error:courseError}=await supabase.from("courses").update({status:"draft",review_notes:reviewNotes,reviewed_by:user.id,reviewed_at:new Date().toISOString()}).eq("id",courseId).eq("status",course.status);
    if(courseError)redirect("/admin/courses/"+courseId+"?error="+message("Assessment returned, but the course must also be reopened for instructor revisions."));
  }
  redirect("/admin/courses/" + courseId + "?notice=" + message("Assessment returned to draft for revision. The course was reopened if it was still under academic review."));
}

export async function publishAssessmentAction(formData: FormData) {
  const { supabase, user } = await requireSuperAdmin();
  const courseId = String(formData.get("courseId") ?? "");
  const assessmentId = String(formData.get("assessmentId") ?? "");
  if (!uuidPattern.test(courseId) || !uuidPattern.test(assessmentId)) redirect("/admin");
  const { data: course } = await supabase.from("courses").select("id,status").eq("id",courseId).maybeSingle();
  if (!course || course.status !== "published") redirect("/admin/courses/" + courseId + "?error=" + message("Publish the course before making its assessment available to learners."));
  const { data: questions } = await supabase.from("assessment_questions").select("id,question_type").eq("assessment_id",assessmentId);
  if (!questions?.length) redirect("/admin/courses/" + courseId + "?error=" + message("An assessment needs at least one question before publication."));
  const mcqIds=questions.filter((question)=>question.question_type==="multiple_choice").map((question)=>question.id);
  if(mcqIds.length){const {data:keys}=await supabase.from("assessment_answer_keys").select("question_id,correct_answer").in("question_id",mcqIds);const keyed=new Set((keys||[]).filter((key)=>key.correct_answer!==null).map((key)=>key.question_id));if(mcqIds.some((id)=>!keyed.has(id)))redirect("/admin/courses/"+courseId+"?error="+message("An assessment is missing a multiple-choice answer key."));}
  const {data,error}=await supabase.from("assessments").update({status:"published",published_by:user.id,published_at:new Date().toISOString()}).eq("id",assessmentId).eq("course_id",courseId).eq("status","approved").select("id").maybeSingle();
  if(error||!data)redirect("/admin/courses/"+courseId+"?error="+message("Only an approved assessment can be published."));
  redirect("/admin/courses/"+courseId+"?notice="+message("Assessment published and made available to enrolled learners."));
}

export async function unpublishAssessmentAction(formData: FormData) {
  const { supabase } = await requireSuperAdmin();
  const courseId = String(formData.get("courseId") ?? "");
  const assessmentId = String(formData.get("assessmentId") ?? "");
  if (!uuidPattern.test(courseId) || !uuidPattern.test(assessmentId)) redirect("/admin");
  const {data,error}=await supabase.from("assessments").update({status:"approved"}).eq("id",assessmentId).eq("course_id",courseId).eq("status","published").select("id").maybeSingle();
  if(error||!data)redirect("/admin/courses/"+courseId+"?error="+message("Assessment could not be unpublished."));
  redirect("/admin/courses/"+courseId+"?notice="+message("Assessment unpublished. It remains approved for future publication."));
}



