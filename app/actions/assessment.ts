"use server";

import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";

const message=(value:string)=>encodeURIComponent(value.slice(0,180));
const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function submitAssessmentAction(formData:FormData){
 const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();if(error||!user)redirect("/login");
 const assessmentId=String(formData.get("assessmentId")??"");if(!uuidPattern.test(assessmentId))redirect("/dashboard");
 const {data:assessment}=await supabase.from("assessments").select("id,course_id,module_id,assessment_type,status,attempts_allowed").eq("id",assessmentId).eq("status","published").maybeSingle();
 if(!assessment)redirect("/dashboard");
 const {data:enrollment}=await supabase.from("enrollments").select("id,status").eq("user_id",user.id).eq("course_id",assessment.course_id).maybeSingle();
 if(!enrollment||!["active","completed"].includes(enrollment.status))redirect("/learning/"+assessment.course_id);
 const {data:pendingAttempt,error:pendingAttemptError}=await supabase.from("assessment_attempts").select("id").eq("assessment_id",assessmentId).eq("user_id",user.id).eq("status","submitted").limit(1).maybeSingle();
 if(pendingAttemptError)redirect("/assessment/"+assessmentId+"?error="+message("Your previous submission status could not be verified. Please try again."));
 if(pendingAttempt)redirect("/assessment/"+assessmentId+"?notice="+message("Your previous submission is awaiting academic grading. You can continue after the result is released."));
 if(assessment.module_id){
  const {data:modules,error:modulesError}=await supabase.from("course_modules").select("id,order_number").eq("course_id",assessment.course_id).order("order_number",{ascending:true});
  const currentModuleIndex=(modules||[]).findIndex((item)=>item.id===assessment.module_id);
  if(modulesError||currentModuleIndex<0)redirect("/learning/"+assessment.course_id+"?error="+message("Module sequence could not be verified."));
  const priorModuleIds=(modules||[]).slice(0,currentModuleIndex).map((item)=>item.id);
  if(priorModuleIds.length){
   const {data:priorLessons,error:priorLessonsError}=await supabase.from("lessons").select("id").eq("course_id",assessment.course_id).in("module_id",priorModuleIds).in("status",["approved","published"]);
   const priorLessonIds=(priorLessons||[]).map((item)=>item.id);
   const {data:priorProgress,error:priorProgressError}=priorLessonIds.length?await supabase.from("lesson_progress").select("lesson_id,completed").eq("user_id",user.id).in("lesson_id",priorLessonIds):{data:[],error:null};
   if(priorLessonsError||priorProgressError||priorLessonIds.some((id)=>!(priorProgress||[]).some((row)=>row.lesson_id===id&&row.completed)))redirect("/learning/"+assessment.course_id+"?error="+message("Complete every lesson in earlier modules before starting this assessment."));
   const {data:priorAssessments,error:priorAssessmentsError}=await supabase.from("assessments").select("id,assessment_type,passing_score").eq("course_id",assessment.course_id).in("module_id",priorModuleIds).eq("status","published");
   const priorAssessmentIds=(priorAssessments||[]).map((item)=>item.id);
   const {data:priorAttempts,error:priorAttemptsError}=priorAssessmentIds.length?await supabase.from("assessment_attempts").select("assessment_id,status").eq("user_id",user.id).in("assessment_id",priorAssessmentIds):{data:[],error:null};
   const priorProjectIds=(priorAssessments||[]).filter((item)=>item.assessment_type==="project").map((item)=>item.id);
   const {data:priorProjectSubmissions,error:priorProjectSubmissionsError}=priorProjectIds.length?await supabase.from("project_submissions").select("assessment_id,status,final_score").eq("user_id",user.id).in("assessment_id",priorProjectIds):{data:[],error:null};
   if(priorAssessmentsError||priorAttemptsError||priorProjectSubmissionsError||(priorAssessments||[]).some((priorAssessment)=>priorAssessment.assessment_type==="project"?!((priorProjectSubmissions||[]).some((row)=>row.assessment_id===priorAssessment.id&&row.status==="accepted"&&Number(row.final_score??0)>=Number(priorAssessment.passing_score))):!((priorAttempts||[]).some((row)=>row.assessment_id===priorAssessment.id&&row.status==="passed"))))redirect("/learning/"+assessment.course_id+"?error="+message("Pass every published assessment in earlier modules before starting this assessment."));
  }
  const {data:moduleLessons,error:moduleLessonsError}=await supabase.from("lessons").select("id").eq("course_id",assessment.course_id).eq("module_id",assessment.module_id).in("status",["approved","published"]);
  if(moduleLessonsError||!moduleLessons?.length)redirect("/learning/"+assessment.course_id+"?error="+message("This module has no available lessons yet."));
  const lessonIds=moduleLessons.map((lesson)=>lesson.id);
  const {data:progressRows,error:progressError}=await supabase.from("lesson_progress").select("lesson_id,completed").eq("user_id",user.id).in("lesson_id",lessonIds);
  if(progressError||lessonIds.some((lessonId)=>!(progressRows||[]).some((row)=>row.lesson_id===lessonId&&row.completed)))redirect("/learning/"+assessment.course_id+"?error="+message("Complete all published lessons in this module before submitting its assessment."));
 }else{const {data:courseLessons,error:courseLessonsError}=await supabase.from("lessons").select("id").eq("course_id",assessment.course_id).in("status",["approved","published"]);if(courseLessonsError||!courseLessons?.length)redirect("/learning/"+assessment.course_id+"?error="+message("The course has no available lessons yet."));const courseLessonIds=courseLessons.map((lesson)=>lesson.id);const {data:courseProgress,error:courseProgressError}=await supabase.from("lesson_progress").select("lesson_id,completed").eq("user_id",user.id).in("lesson_id",courseLessonIds);if(courseProgressError||courseLessonIds.some((id)=>!(courseProgress||[]).some((row)=>row.lesson_id===id&&row.completed)))redirect("/learning/"+assessment.course_id+"?error="+message("Complete all published course lessons before submitting the final assessment."));const {data:moduleAssessments,error:moduleAssessmentsError}=await supabase.from("assessments").select("id,assessment_type,passing_score").eq("course_id",assessment.course_id).eq("status","published").not("module_id","is",null);if(moduleAssessmentsError)redirect("/learning/"+assessment.course_id+"?error="+message("Module assessment prerequisites could not be verified."));const moduleAssessmentIds=(moduleAssessments||[]).map((item)=>item.id);if(moduleAssessmentIds.length){const {data:moduleAttempts,error:moduleAttemptsError}=await supabase.from("assessment_attempts").select("assessment_id,status").eq("user_id",user.id).in("assessment_id",moduleAssessmentIds);const moduleProjectIds=(moduleAssessments||[]).filter((item)=>item.assessment_type==="project").map((item)=>item.id);const {data:moduleProjectSubmissions,error:moduleProjectSubmissionsError}=moduleProjectIds.length?await supabase.from("project_submissions").select("assessment_id,status,final_score").eq("user_id",user.id).in("assessment_id",moduleProjectIds):{data:[],error:null};if(moduleAttemptsError||moduleProjectSubmissionsError||(moduleAssessments||[]).some((item)=>item.assessment_type==="project"?!((moduleProjectSubmissions||[]).some((submission)=>submission.assessment_id===item.id&&submission.status==="accepted"&&Number(submission.final_score??0)>=Number(item.passing_score))):!((moduleAttempts||[]).some((attempt)=>attempt.assessment_id===item.id&&attempt.status==="passed"))))redirect("/learning/"+assessment.course_id+"?error="+message("Pass every published module assessment before submitting the final assessment."));}}
 const {data:questions,error:questionsError}=await supabase.from("assessment_questions").select("id,question_type,options").eq("assessment_id",assessmentId).order("order_number",{ascending:true});
 if(questionsError||!questions?.length)redirect("/assessment/"+assessmentId+"?error="+message("Assessment questions could not be loaded."));
 const answers:Record<string,string>={};
 for(const question of questions){
  const value=String(formData.get("question_"+question.id)??"").trim();
  if(!value||value.length>5000)redirect("/assessment/"+assessmentId+"?error="+message("Please answer every question. Answers must be 5,000 characters or less."));
  if(question.question_type==="multiple_choice"){
   const options=Array.isArray(question.options)?question.options.filter((option):option is string=>typeof option==="string"):[];
   if(!options.includes(value))redirect("/assessment/"+assessmentId+"?error="+message("A selected choice is not valid for its question."));
  }
  answers[question.id]=value;
 }
 const {data:attemptId,error:submitError}=await supabase.rpc("submit_assessment_attempt",{target_assessment_id:assessmentId,attempt_answers:answers});
 if(submitError||!attemptId)redirect("/assessment/"+assessmentId+"?error="+message(submitError?.message||"Submission failed. Please try again."));
 const {data:attempt}=await supabase.from("assessment_attempts").select("score,status").eq("id",attemptId).maybeSingle();
 if(attempt?.status==="passed")redirect("/learning/"+assessment.course_id+"?notice="+message("Assessment passed! Your result has been recorded."));
 if(attempt?.status==="failed")redirect("/assessment/"+assessmentId+"?notice="+message("Your quiz was submitted and scored. You can review your result and try again if attempts remain."));
 redirect("/assessment/"+assessmentId+"?notice="+message("Your assessment has been submitted and is awaiting academic grading."));
}

export async function gradeAssessmentAction(formData:FormData){
 const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();if(error||!user)redirect("/login");
 const courseId=String(formData.get("courseId")??"");const assessmentId=String(formData.get("assessmentId")??"");const attemptId=String(formData.get("attemptId")??"");
 const score=Number(formData.get("score")??-1);const feedback=String(formData.get("feedback")??"").trim();
 if(!uuidPattern.test(courseId)||!uuidPattern.test(assessmentId)||!uuidPattern.test(attemptId))redirect("/instructor");
 if(!Number.isFinite(score)||score<0||score>100||feedback.length<10||feedback.length>5000)redirect("/instructor/courses/"+courseId+"/assessments/"+assessmentId+"?error="+message("Score must be 0–100 and feedback must contain 10–5,000 characters."));
 const {data:profile,error:profileError}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();
 if(profileError||!profile||!["instructor","academic_admin","admin","super_admin"].includes(profile.role))redirect("/dashboard");
 const {data:course,error:courseError}=await supabase.from("courses").select("id,instructor_id").eq("id",courseId).maybeSingle();
 const isAcademicStaff=["academic_admin","admin","super_admin"].includes(profile.role);
 if(courseError||!course||(!isAcademicStaff&&course.instructor_id!==user.id))redirect("/instructor");
 const {data:attempt,error:attemptLookupError}=await supabase.from("assessment_attempts").select("id,assessment_id,status").eq("id",attemptId).maybeSingle();
 const {data:assessment,error:assessmentLookupError}=attempt?.assessment_id?await supabase.from("assessments").select("id,course_id").eq("id",attempt.assessment_id).maybeSingle():{data:null,error:null};
 if(attemptLookupError||assessmentLookupError||!attempt||!assessment||attempt.assessment_id!==assessmentId||assessment.course_id!==courseId||attempt.status!=="submitted")redirect("/instructor/courses/"+courseId+"/assessments/"+assessmentId+"?error="+message("This submitted attempt does not match the selected course and assessment."));
 const {data:result,error:gradeError}=await supabase.rpc("grade_assessment_attempt",{target_attempt_id:attemptId,grade_score:score,grade_feedback:feedback});
 if(gradeError||!result)redirect("/instructor/courses/"+courseId+"/assessments/"+assessmentId+"?error="+message("Grading failed. Confirm that this attempt is submitted and belongs to your course."));
 redirect("/instructor/courses/"+courseId+"/assessments/"+assessmentId+"?notice="+message("Assessment graded. Result: "+result.toUpperCase()+"."));
}
