"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const authorRoles = ["instructor", "instructional_designer", "academic_admin", "admin", "super_admin"];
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
  const durationRaw = String(formData.get("durationValue") ?? "").trim();
  const durationUnit = String(formData.get("durationUnit") ?? "hours").trim().toLowerCase();
  const courseCode = String(formData.get("courseCode") ?? "").trim();
  const priceRaw = String(formData.get("price") ?? "0").trim();
  const durationValue = durationRaw ? Number(durationRaw) : null;
  const durationHours = durationValue === null ? null : Math.round(durationValue * (durationUnit === "days" ? 8 : durationUnit === "weeks" ? 40 : 1));
  const price = Number(priceRaw);

  if (title.length < 3 || title.length > 120 || description.length > 2000) {
    redirect("/instructor?error=" + notice("Course title must be 3–120 characters; description must be 2,000 characters or less."));
  }
  if ((durationValue !== null && (!Number.isInteger(durationValue) || durationValue < 1 || durationValue > 2000)) || !["hours","days","weeks"].includes(durationUnit) || courseCode.length > 40 || !Number.isFinite(price) || price < 0 || price > 100000000) {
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
      duration_value: durationValue,
      duration_unit: durationUnit,
      course_code: courseCode || null,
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
  const moduleId = String(formData.get("moduleId") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const orderNumber = Number(formData.get("orderNumber") ?? 0);
  const lessonType = String(formData.get("lessonType") ?? "text");
  const videoUrl = String(formData.get("videoUrl") ?? "").trim();

  if (!uuidPattern.test(courseId)) redirect("/instructor");
  if (moduleId && !uuidPattern.test(moduleId)) redirect("/instructor/courses/" + courseId);
  if (moduleId) { const {data:module}=await supabase.from("course_modules").select("id").eq("id",moduleId).eq("course_id",courseId).maybeSingle(); if(!module) redirect("/instructor/courses/"+courseId+"?error="+notice("Select a module belonging to this course.")); }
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
    module_id: moduleId || null,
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
  const { supabase, user, role } = await requireCourseAuthor();
  const courseId = String(formData.get("courseId") ?? "");
  if (!uuidPattern.test(courseId)) redirect("/instructor");

  const { data: course } = await supabase.from("courses")
    .select("id,status,instructor_id,description,learning_objectives")
    .eq("id",courseId).maybeSingle();
  if (!course || course.status !== "draft" || (!["academic_admin", "admin", "super_admin"].includes(role) && course.instructor_id !== user.id)) {
    redirect("/instructor/courses/" + courseId + "?error=" + notice("Only your editable draft course can be submitted."));
  }
  if ((course.description || "").trim().length < 50) {
    redirect("/instructor/courses/" + courseId + "?error=" + notice("Add a meaningful course description (at least 50 characters) before submission."));
  }
  const outcomes = Array.isArray(course.learning_objectives) ? course.learning_objectives.filter((item)=>typeof item==="string"&&item.trim().length>=3) : [];
  if (outcomes.length < 3) {
    redirect("/instructor/courses/" + courseId + "?error=" + notice("Add at least three measurable learning outcomes before submission."));
  }

  const { data: modules } = await supabase.from("course_modules").select("id").eq("course_id",courseId);
  if (!modules?.length) redirect("/instructor/courses/" + courseId + "?error=" + notice("Organize the course into at least one learning module before submission."));
  const { data: lessons } = await supabase.from("lessons").select("id,module_id,lesson_type,content,video_url").eq("course_id",courseId);
  if (!lessons?.length) redirect("/instructor/courses/" + courseId + "?error=" + notice("Add at least one lesson before submission."));
  if (lessons.some((lesson)=>!lesson.module_id || !modules.some((module)=>module.id===lesson.module_id))) {
    redirect("/instructor/courses/" + courseId + "?error=" + notice("Assign every lesson to a course module before submission."));
  }
  if (lessons.some((lesson)=>lesson.lesson_type==="text"&&(lesson.content||"").trim().length<50 || lesson.lesson_type==="video"&&!(lesson.video_url||"").startsWith("https://"))) {
    redirect("/instructor/courses/" + courseId + "?error=" + notice("Complete each text lesson with substantive content and provide a secure video URL for video lessons."));
  }

  const { data: assessments } = await supabase.from("assessments").select("id,status,assessment_type,module_id").eq("course_id",courseId);
  if (!assessments?.length) redirect("/instructor/courses/" + courseId + "?error=" + notice("Create at least one quiz or practical project and submit it for academic review before submitting the course."));
  if (assessments.some((assessment)=>!["approved","published"].includes(assessment.status))) {
    redirect("/instructor/courses/" + courseId + "?error=" + notice("All course assessments must be approved by academic staff before the course can be submitted."));
  }
  const missingModuleAssessment=modules.find((module)=>!assessments.some((assessment)=>assessment.module_id===module.id&&assessment.assessment_type==="quiz")||!assessments.some((assessment)=>assessment.module_id===module.id&&assessment.assessment_type==="project"));
  if(missingModuleAssessment)redirect("/instructor/courses/"+courseId+"?error="+notice("Each module needs its own approved quiz and practical project before course submission."));
  if(!assessments.some((assessment)=>assessment.module_id===null&&assessment.assessment_type==="project"))redirect("/instructor/courses/"+courseId+"?error="+notice("Add an approved final course project (leave its module assignment set to Final course assessment)."));
  const assessmentIds=assessments.map((assessment)=>assessment.id);
  const {data:questions}=await supabase.from("assessment_questions").select("id,question_type").in("assessment_id",assessmentIds);
  if(!questions?.length)redirect("/instructor/courses/"+courseId+"?error="+notice("The course assessments must contain at least one question."));
  const mcqIds=questions.filter((question)=>question.question_type==="multiple_choice").map((question)=>question.id);
  if(mcqIds.length){
    const {data:keys}=await supabase.from("assessment_answer_keys").select("question_id,correct_answer").in("question_id",mcqIds);
    const keyed=new Set((keys||[]).filter((key)=>key.correct_answer!==null).map((key)=>key.question_id));
    if(mcqIds.some((id)=>!keyed.has(id)))redirect("/instructor/courses/"+courseId+"?error="+notice("Every multiple-choice assessment question must have a complete answer key."));
  }

  const { data, error } = await supabase.from("courses")
    .update({ status: "submitted", updated_at: new Date().toISOString() })
    .eq("id", courseId).eq("status","draft")
    .select("id").maybeSingle();

  if (error || !data) {
    redirect("/instructor/courses/" + courseId + "?error=" + notice("This course could not be submitted. Confirm that it is still a draft and try again."));
  }

  redirect("/instructor/courses/" + courseId + "?notice=" + notice("Course submitted for academic review. The course, lessons, modules, and approved assessments are now frozen."));
}

export async function updateLessonAction(formData: FormData) {
  const { supabase } = await requireCourseAuthor();
  const courseId = String(formData.get("courseId") ?? "");
  const lessonId = String(formData.get("lessonId") ?? "");
  const moduleId = String(formData.get("moduleId") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const orderNumber = Number(formData.get("orderNumber") ?? 0);
  const lessonType = String(formData.get("lessonType") ?? "text");
  const videoUrl = String(formData.get("videoUrl") ?? "").trim();

  if (!uuidPattern.test(courseId) || !uuidPattern.test(lessonId)) redirect("/instructor");
  if (moduleId && !uuidPattern.test(moduleId)) redirect("/instructor/courses/" + courseId);
  if (moduleId) { const {data:module}=await supabase.from("course_modules").select("id").eq("id",moduleId).eq("course_id",courseId).maybeSingle(); if(!module) redirect("/instructor/courses/"+courseId+"?error="+notice("Select a module belonging to this course.")); }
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
    module_id: moduleId || null,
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

export async function createAssessmentAction(formData: FormData) {
  const { supabase, user, role } = await requireCourseAuthor();
  const courseId = String(formData.get("courseId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const assessmentType = String(formData.get("assessmentType") ?? "quiz");
  const passingScore = Number(formData.get("passingScore") ?? 70);
  const attemptsAllowed = Number(formData.get("attemptsAllowed") ?? 3);
  const moduleIdRaw = String(formData.get("moduleId") ?? "").trim();
  const moduleId = moduleIdRaw && moduleIdRaw !== "final" ? moduleIdRaw : null;
  if (!uuidPattern.test(courseId) || (moduleId && !uuidPattern.test(moduleId))) redirect("/instructor");
  if (title.length < 3 || title.length > 180 || description.length > 3000 || !["quiz","project"].includes(assessmentType)) {
    redirect("/instructor/courses/" + courseId + "/assessments?error=" + notice("Check the assessment title, description, and type."));
  }
  if (!Number.isInteger(passingScore) || passingScore < 0 || passingScore > 100 || !Number.isInteger(attemptsAllowed) || attemptsAllowed < 1 || attemptsAllowed > 10) {
    redirect("/instructor/courses/" + courseId + "/assessments?error=" + notice("Passing score must be 0–100 and attempts must be 1–10."));
  }

  const { data: course } = await supabase.from("courses").select("id,status,instructor_id").eq("id",courseId).maybeSingle();
  if (!course || (!["academic_admin", "admin", "super_admin"].includes(role) && (course.instructor_id !== user.id || !["draft","published"].includes(course.status)))) {
    redirect("/instructor");
  }

  if (moduleId) { const {data:module}=await supabase.from("course_modules").select("id").eq("id",moduleId).eq("course_id",courseId).maybeSingle(); if(!module) redirect("/instructor/courses/"+courseId+"/assessments?error="+notice("Select a module belonging to this course.")); }

  const { data: assessment, error } = await supabase.from("assessments").insert({
    course_id: courseId,
    module_id: moduleId,
    assessment_type: assessmentType,
    title,
    description: description || null,
    passing_score: passingScore,
    attempts_allowed: attemptsAllowed,
    status: "draft",
    created_by: user.id,
  }).select("id").single();

  if (error || !assessment) redirect("/instructor/courses/" + courseId + "/assessments?error=" + notice("Assessment draft could not be created."));
  redirect("/instructor/courses/" + courseId + "/assessments/" + assessment.id + "?notice=" + notice("Assessment draft created. Add questions before submitting for academic review."));
}

export async function createAssessmentQuestionAction(formData: FormData) {
  const { supabase, user, role } = await requireCourseAuthor();
  const courseId = String(formData.get("courseId") ?? "");
  const assessmentId = String(formData.get("assessmentId") ?? "");
  const prompt = String(formData.get("prompt") ?? "").trim();
  const questionType = String(formData.get("questionType") ?? "multiple_choice");
  const optionsText = String(formData.get("options") ?? "").trim();
  const correctAnswer = String(formData.get("correctAnswer") ?? "").trim();
  const points = Number(formData.get("points") ?? 1);
  const orderNumber = Number(formData.get("orderNumber") ?? 1);
  if (!uuidPattern.test(courseId) || !uuidPattern.test(assessmentId)) redirect("/instructor");
  if (prompt.length < 3 || prompt.length > 5000 || !["multiple_choice","short_answer"].includes(questionType) || !Number.isInteger(points) || points < 1 || points > 100 || !Number.isInteger(orderNumber) || orderNumber < 1 || orderNumber > 1000) {
    redirect("/instructor/courses/" + courseId + "/assessments/" + assessmentId + "?error=" + notice("Check the prompt, question type, points, and order."));
  }
  const options = questionType === "multiple_choice" ? optionsText.split("\n").map((option)=>option.trim()).filter(Boolean) : [];
  if (questionType === "multiple_choice" && (options.length < 2 || options.length > 8 || options.some((option)=>option.length>500) || !options.includes(correctAnswer))) {
    redirect("/instructor/courses/" + courseId + "/assessments/" + assessmentId + "?error=" + notice("Multiple-choice questions need 2–8 options and a correct answer matching one option."));
  }

  const { data: assessment } = await supabase.from("assessments").select("id,course_id,status").eq("id",assessmentId).eq("course_id",courseId).maybeSingle();
  const { data: course } = await supabase.from("courses").select("id,status,instructor_id").eq("id",courseId).maybeSingle();
  if (!assessment || !course || assessment.status !== "draft" || (!["academic_admin", "admin", "super_admin"].includes(role) && (course.instructor_id !== user.id || course.status !== "draft"))) {
    redirect("/instructor/courses/" + courseId + "/assessments?error=" + notice("This assessment is frozen or you do not have authoring access."));
  }

  const { data: question, error } = await supabase.from("assessment_questions").insert({
    assessment_id: assessmentId,
    prompt,
    question_type: questionType,
    options,
    points,
    order_number: orderNumber,
  }).select("id").single();
  if (error || !question) redirect("/instructor/courses/" + courseId + "/assessments/" + assessmentId + "?error=" + notice("Question could not be saved. Check its order number."));
  if (questionType === "multiple_choice") {
    const { error: keyError } = await supabase.from("assessment_answer_keys").insert({question_id:question.id,correct_answer:correctAnswer});
    if (keyError) {
      await supabase.from("assessment_questions").delete().eq("id",question.id);
      redirect("/instructor/courses/" + courseId + "/assessments/" + assessmentId + "?error=" + notice("The question was rolled back because its answer key could not be saved."));
    }
  }
  redirect("/instructor/courses/" + courseId + "/assessments/" + assessmentId + "?notice=" + notice("Question saved to the assessment draft."));
}


export async function updateAssessmentAction(formData: FormData) {
  const { supabase, user, role } = await requireCourseAuthor();
  const courseId=String(formData.get("courseId")??"");
  const assessmentId=String(formData.get("assessmentId")??"");
  const title=String(formData.get("title")??"").trim();
  const description=String(formData.get("description")??"").trim();
  const assessmentType=String(formData.get("assessmentType")??"quiz");
  const passingScore=Number(formData.get("passingScore")??70);
  const attemptsAllowed=Number(formData.get("attemptsAllowed")??3);
  const moduleIdRaw=String(formData.get("moduleId")??"").trim();const moduleId=moduleIdRaw&&moduleIdRaw!=="final"?moduleIdRaw:null;
  if(!uuidPattern.test(courseId)||!uuidPattern.test(assessmentId)||(moduleId&&!uuidPattern.test(moduleId)))redirect("/instructor");
  const target="/instructor/courses/"+courseId+"/assessments/"+assessmentId;
  if(title.length<3||title.length>180||description.length>3000||!["quiz","project"].includes(assessmentType)||!Number.isInteger(passingScore)||passingScore<0||passingScore>100||!Number.isInteger(attemptsAllowed)||attemptsAllowed<1||attemptsAllowed>10)redirect(target+"?error="+notice("Check the title, description, assessment type, passing score, and attempts."));
  const {data:course}=await supabase.from("courses").select("id,status,instructor_id").eq("id",courseId).maybeSingle();
  const {data:assessment}=await supabase.from("assessments").select("id,status").eq("id",assessmentId).eq("course_id",courseId).maybeSingle();
  if(!course||!assessment||assessment.status!=="draft"||(!["academic_admin","admin","super_admin"].includes(role)&&(course.instructor_id!==user.id||!["draft","published"].includes(course.status))))redirect(target+"?error="+notice("Only an editable draft assessment can be changed."));
  if(moduleId){const {data:module}=await supabase.from("course_modules").select("id").eq("id",moduleId).eq("course_id",courseId).maybeSingle();if(!module)redirect(target+"?error="+notice("Select a module belonging to this course."));}
  const {data,error}=await supabase.from("assessments").update({title,description:description||null,assessment_type:assessmentType,module_id:moduleId,passing_score:passingScore,attempts_allowed:attemptsAllowed,updated_at:new Date().toISOString()}).eq("id",assessmentId).eq("status","draft").select("id").maybeSingle();
  if(error||!data)redirect(target+"?error="+notice("Assessment could not be updated."));
  redirect(target+"?notice="+notice("Assessment details updated."));
}

export async function updateAssessmentQuestionAction(formData: FormData) {
  const {supabase,user,role}=await requireCourseAuthor();
  const courseId=String(formData.get("courseId")??"");const assessmentId=String(formData.get("assessmentId")??"");const questionId=String(formData.get("questionId")??"");
  const prompt=String(formData.get("prompt")??"").trim();const questionType=String(formData.get("questionType")??"multiple_choice");const optionsText=String(formData.get("options")??"").trim();const correctAnswer=String(formData.get("correctAnswer")??"").trim();const points=Number(formData.get("points")??1);const orderNumber=Number(formData.get("orderNumber")??1);
  if(!uuidPattern.test(courseId)||!uuidPattern.test(assessmentId)||!uuidPattern.test(questionId))redirect("/instructor");
  const target="/instructor/courses/"+courseId+"/assessments/"+assessmentId;
  if(prompt.length<3||prompt.length>5000||!["multiple_choice","short_answer"].includes(questionType)||!Number.isInteger(points)||points<1||points>100||!Number.isInteger(orderNumber)||orderNumber<1||orderNumber>1000)redirect(target+"?error="+notice("Check the question, type, points, and order."));
  const options=questionType==="multiple_choice"?optionsText.split("\n").map(v=>v.trim()).filter(Boolean):[];
  if(questionType==="multiple_choice"&&(options.length<2||options.length>8||options.some(v=>v.length>500)||!options.includes(correctAnswer)))redirect(target+"?error="+notice("Multiple-choice questions need 2–8 options and a correct answer matching one option."));
  const {data:assessment}=await supabase.from("assessments").select("id,status,course_id").eq("id",assessmentId).eq("course_id",courseId).maybeSingle();
  const {data:course}=await supabase.from("courses").select("id,status,instructor_id").eq("id",courseId).maybeSingle();
  if(!assessment||assessment.status!=="draft"||!course||(!["academic_admin","admin","super_admin"].includes(role)&&(course.instructor_id!==user.id||!["draft","published"].includes(course.status))))redirect(target+"?error="+notice("This question is frozen or you do not have authoring access."));
  const {data,error}=await supabase.from("assessment_questions").update({prompt,question_type:questionType,options,points,order_number:orderNumber}).eq("id",questionId).eq("assessment_id",assessmentId).select("id").maybeSingle();
  if(error||!data)redirect(target+"?error="+notice("Question could not be updated."));
  if(questionType==="multiple_choice"){
    const {error:keyError}=await supabase.from("assessment_answer_keys").upsert({question_id:questionId,correct_answer:correctAnswer},{onConflict:"question_id"});
    if(keyError)redirect(target+"?error="+notice("Question was updated, but its answer key could not be saved. Please edit and retry."));
  }else{
    const {error:keyError}=await supabase.from("assessment_answer_keys").delete().eq("question_id",questionId);
    if(keyError)redirect(target+"?error="+notice("Question was updated, but its obsolete answer key could not be removed."));
  }
  redirect(target+"?notice="+notice("Question updated."));
}

export async function deleteAssessmentQuestionAction(formData: FormData) {
  const {supabase,user,role}=await requireCourseAuthor();
  const courseId=String(formData.get("courseId")??"");const assessmentId=String(formData.get("assessmentId")??"");const questionId=String(formData.get("questionId")??"");
  if(!uuidPattern.test(courseId)||!uuidPattern.test(assessmentId)||!uuidPattern.test(questionId))redirect("/instructor");
  const target="/instructor/courses/"+courseId+"/assessments/"+assessmentId;
  const {data:assessment}=await supabase.from("assessments").select("id,status").eq("id",assessmentId).eq("course_id",courseId).maybeSingle();
  const {data:course}=await supabase.from("courses").select("id,status,instructor_id").eq("id",courseId).maybeSingle();
  if(!assessment||assessment.status!=="draft"||!course||(!["admin","super_admin"].includes(role)&&( !["instructor","instructional_designer"].includes(role)||course.instructor_id!==user.id||!["draft","published"].includes(course.status))))redirect(target+"?error="+notice("Only questions in your editable draft assessments can be deleted."));
  const {data,error}=await supabase.from("assessment_questions").delete().eq("id",questionId).eq("assessment_id",assessmentId).select("id").maybeSingle();
  if(error||!data)redirect(target+"?error="+notice("Question could not be deleted."));
  redirect(target+"?notice="+notice("Question deleted."));
}

export async function deleteAssessmentAction(formData: FormData) {
  const {supabase,user,role}=await requireCourseAuthor();
  const courseId=String(formData.get("courseId")??"");const assessmentId=String(formData.get("assessmentId")??"");
  if(!uuidPattern.test(courseId)||!uuidPattern.test(assessmentId))redirect("/instructor");
  const target="/instructor/courses/"+courseId+"/assessments";
  const {data:course}=await supabase.from("courses").select("id,status,instructor_id").eq("id",courseId).maybeSingle();
  const {data:assessment}=await supabase.from("assessments").select("id,status").eq("id",assessmentId).eq("course_id",courseId).maybeSingle();
  const allowed=course&&assessment&&assessment.status==="draft"&&(["admin","super_admin"].includes(role)||(["instructor","instructional_designer"].includes(role)&&course.instructor_id===user.id&&course.status==="draft"));
  if(!allowed)redirect(target+"?error="+notice("Only an assessment draft in your editable course can be deleted."));
  const {data,error}=await supabase.from("assessments").delete().eq("id",assessmentId).eq("status","draft").select("id").maybeSingle();
  if(error||!data)redirect(target+"?error="+notice("Assessment could not be deleted."));
  redirect(target+"?notice="+notice("Assessment and its saved questions were deleted."));
}

export async function deleteLessonAction(formData: FormData) {
  const {supabase,user,role}=await requireCourseAuthor();
  const courseId=String(formData.get("courseId")??"");const lessonId=String(formData.get("lessonId")??"");
  if(!uuidPattern.test(courseId)||!uuidPattern.test(lessonId))redirect("/instructor");
  const target="/instructor/courses/"+courseId;
  const {data:course}=await supabase.from("courses").select("id,status,instructor_id").eq("id",courseId).maybeSingle();
  const allowed=course&&(["admin","super_admin"].includes(role)||(["instructor","instructional_designer"].includes(role)&&course.instructor_id===user.id&&course.status==="draft"));
  if(!allowed)redirect(target+"?error="+notice("Only lessons in your editable draft course can be deleted."));
  const {data,error}=await supabase.from("lessons").delete().eq("id",lessonId).eq("course_id",courseId).select("id").maybeSingle();
  if(error||!data)redirect(target+"?error="+notice("Lesson could not be deleted."));
  redirect(target+"?notice="+notice("Lesson deleted."));
}

export async function updateCourseAction(formData: FormData) {
  const { supabase, user, role } = await requireCourseAuthor();
  const courseId = String(formData.get("courseId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const level = String(formData.get("level") ?? "").trim();
  const durationRaw = String(formData.get("durationValue") ?? "").trim();
  const durationUnit = String(formData.get("durationUnit") ?? "hours").trim().toLowerCase();
  const courseCode = String(formData.get("courseCode") ?? "").trim();
  const priceRaw = String(formData.get("price") ?? "0").trim();
  const durationValue = durationRaw ? Number(durationRaw) : null;
  const durationHours = durationValue === null ? null : Math.round(durationValue * (durationUnit === "days" ? 8 : durationUnit === "weeks" ? 40 : 1));
  const price = Number(priceRaw);
  const objectivesRaw = String(formData.get("learningObjectives") ?? "");
  const learningObjectives = objectivesRaw.split("\n").map((item)=>item.trim()).filter(Boolean);

  if (!uuidPattern.test(courseId)) redirect("/instructor");
  if (title.length < 3 || title.length > 120 || description.length > 2000 || category.length > 120 || level.length > 80) {
    redirect("/instructor/courses/" + courseId + "?error=" + notice("Check the course title, description, category, and level lengths."));
  }
  if ((durationValue !== null && (!Number.isInteger(durationValue) || durationValue < 1 || durationValue > 2000)) || !["hours","days","weeks"].includes(durationUnit) || courseCode.length > 40 || !Number.isFinite(price) || price < 0 || price > 100000000) {
    redirect("/instructor/courses/" + courseId + "?error=" + notice("Enter a valid duration and non-negative course price."));
  }
  if (learningObjectives.length > 20 || learningObjectives.some((item)=>item.length<3||item.length>300)) {
    redirect("/instructor/courses/" + courseId + "?error=" + notice("Add up to 20 learning outcomes, each 3–300 characters."));
  }

  const { data: course } = await supabase.from("courses").select("id,status,instructor_id").eq("id",courseId).maybeSingle();
  if (!course || (!["academic_admin", "admin", "super_admin"].includes(role) && (course.instructor_id!==user.id || course.status!=="draft"))) {
    redirect("/instructor");
  }

  const { data, error } = await supabase.from("courses").update({
    title,
    description: description || null,
    category: category || null,
    level: level || null,
    duration_hours: durationHours,
    duration_value: durationValue,
    duration_unit: durationUnit,
    course_code: courseCode || null,
    price,
    learning_objectives: learningObjectives,
    updated_at: new Date().toISOString(),
  }).eq("id",courseId).select("id").maybeSingle();

  if(error||!data)redirect("/instructor/courses/"+courseId+"?error="+notice("Course details could not be updated."));
  redirect("/instructor/courses/"+courseId+"?notice="+notice("Course details and learning outcomes updated."));
}

export async function submitAssessmentForReviewAction(formData: FormData) {
  const { supabase, user, role } = await requireCourseAuthor();
  const courseId = String(formData.get("courseId") ?? "");
  const assessmentId = String(formData.get("assessmentId") ?? "");
  if (!uuidPattern.test(courseId) || !uuidPattern.test(assessmentId)) redirect("/instructor");

  const { data: course } = await supabase.from("courses").select("id,status,instructor_id").eq("id",courseId).maybeSingle();
  const { data: assessment } = await supabase.from("assessments").select("id,status").eq("id",assessmentId).eq("course_id",courseId).maybeSingle();
  if (!course || !assessment || assessment.status !== "draft" || (!["academic_admin", "admin", "super_admin"].includes(role) && (course.instructor_id !== user.id || course.status !== "draft"))) {
    redirect("/instructor/courses/" + courseId + "/assessments/" + assessmentId + "?error=" + notice("Assessment is not editable or you do not have authoring access."));
  }

  const { data: questions } = await supabase.from("assessment_questions").select("id,question_type").eq("assessment_id",assessmentId);
  if (!questions?.length) redirect("/instructor/courses/" + courseId + "/assessments/" + assessmentId + "?error=" + notice("Add at least one question before submitting the assessment."));
  const mcqIds = questions.filter((question)=>question.question_type==="multiple_choice").map((question)=>question.id);
  if(mcqIds.length){
    const {data:keys}=await supabase.from("assessment_answer_keys").select("question_id,correct_answer").in("question_id",mcqIds);
    const keyed=new Set((keys||[]).filter((key)=>key.correct_answer!==null).map((key)=>key.question_id));
    if(mcqIds.some((id)=>!keyed.has(id)))redirect("/instructor/courses/"+courseId+"/assessments/"+assessmentId+"?error="+notice("Every multiple-choice question must have a saved answer key."));
  }

  const {data,error}=await supabase.from("assessments").update({status:"submitted",review_notes:null,updated_at:new Date().toISOString()}).eq("id",assessmentId).eq("status","draft").select("id").maybeSingle();
  if(error||!data)redirect("/instructor/courses/"+courseId+"/assessments/"+assessmentId+"?error="+notice("Assessment could not be submitted for academic review."));
  redirect("/instructor/courses/"+courseId+"/assessments/"+assessmentId+"?notice="+notice("Assessment submitted for academic review. Its questions are now frozen."));
}

export async function createCourseModuleAction(formData: FormData) {
  const { supabase, user, role } = await requireCourseAuthor();
  const courseId=String(formData.get("courseId")??"");
  const title=String(formData.get("title")??"").trim();
  const description=String(formData.get("description")??"").trim();
  const orderNumber=Number(formData.get("orderNumber")??1);
  if(!uuidPattern.test(courseId))redirect("/instructor");
  if(title.length<2||title.length>180||description.length>2000||!Number.isInteger(orderNumber)||orderNumber<1||orderNumber>500)redirect("/instructor/courses/"+courseId+"?error="+notice("Check module title, description, and order number."));
  const {data:course}=await supabase.from("courses").select("id,status,instructor_id").eq("id",courseId).maybeSingle();
  if(!course||(!["academic_admin", "admin", "super_admin"].includes(role) &&(course.instructor_id!==user.id||course.status!=="draft")))redirect("/instructor");
  const {error}=await supabase.from("course_modules").insert({course_id:courseId,title,description:description||null,order_number:orderNumber});
  if(error)redirect("/instructor/courses/"+courseId+"?error="+notice("Module could not be saved. Check the module order number."));
  redirect("/instructor/courses/"+courseId+"?notice="+notice("Course module saved."));
}

export async function updateCourseModuleAction(formData: FormData) {
  const {supabase,user,role}=await requireCourseAuthor();
  const courseId=String(formData.get("courseId")??"");const moduleId=String(formData.get("moduleId")??"");
  const title=String(formData.get("title")??"").trim();const description=String(formData.get("description")??"").trim();const orderNumber=Number(formData.get("orderNumber")??1);
  if(!uuidPattern.test(courseId)||!uuidPattern.test(moduleId))redirect("/instructor");
  if(title.length<2||title.length>180||description.length>2000||!Number.isInteger(orderNumber)||orderNumber<1||orderNumber>500)redirect("/instructor/courses/"+courseId+"?error="+notice("Check module title, description, and order number."));
  const {data:course}=await supabase.from("courses").select("id,status,instructor_id").eq("id",courseId).maybeSingle();
  if(!course||(!["academic_admin", "admin", "super_admin"].includes(role) &&(course.instructor_id!==user.id||course.status!=="draft")))redirect("/instructor");
  const {data,error}=await supabase.from("course_modules").update({title,description:description||null,order_number:orderNumber,updated_at:new Date().toISOString()}).eq("id",moduleId).eq("course_id",courseId).select("id").maybeSingle();
  if(error||!data)redirect("/instructor/courses/"+courseId+"?error="+notice("Module could not be updated."));
  redirect("/instructor/courses/"+courseId+"?notice="+notice("Module details updated."));
}
