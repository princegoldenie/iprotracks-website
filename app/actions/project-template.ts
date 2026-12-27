"use server";

import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const notice=(s:string)=>encodeURIComponent(s.slice(0,180));
const bucket="iprotracks-project-templates";
const maxBytes=10*1024*1024;

export async function uploadProjectTemplateAction(formData:FormData){
 const courseId=String(formData.get("courseId")??"");
 const assessmentId=String(formData.get("assessmentId")??"");
 const file=formData.get("templatePdf");
 if(!uuid.test(courseId)||!uuid.test(assessmentId))redirect("/instructor");
 if(!(file instanceof File)||file.size<8||file.size>maxBytes||file.type!=="application/pdf"||!file.name.toLowerCase().endsWith(".pdf"))
  redirect("/instructor/courses/"+courseId+"/assessments/"+assessmentId+"?error="+notice("Upload a valid PDF sample template (maximum 10 MB)."));
 const bytes=Buffer.from(await file.arrayBuffer());
 if(bytes.subarray(0,5).toString("ascii")!=="%PDF-")redirect("/instructor/courses/"+courseId+"/assessments/"+assessmentId+"?error="+notice("The selected template is not a valid PDF."));
 const supabase=await createClient();
 const {data:{user},error}=await supabase.auth.getUser();if(error||!user)redirect("/login");
 const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();
 if(!profile||!["instructor","instructional_designer","academic_admin","admin","super_admin"].includes(profile.role))redirect("/instructor");
 const {data:course,error:courseError}=await supabase.from("courses").select("id,instructor_id").eq("id",courseId).maybeSingle();
 if(courseError||!course||(["instructor","instructional_designer"].includes(profile.role)&&course.instructor_id!==user.id))redirect("/instructor");
 const {data:assessment,error:assessmentError}=await supabase.from("assessments").select("id,course_id,assessment_type,status,template_storage_path").eq("id",assessmentId).eq("course_id",courseId).maybeSingle();
 const templateStatusAllowed=assessment?.status==="draft"||(profile.role==="super_admin"&&["approved","published"].includes(assessment?.status||""));if(assessmentError||!assessment||assessment.assessment_type!=="project"||!templateStatusAllowed)redirect("/instructor/courses/"+courseId+"/assessments/"+assessmentId+"?error="+notice("Templates can be attached to project drafts by course staff, or to approved/published projects by IPPN Super Admin."));
 const path=courseId+"/"+assessmentId+"/"+crypto.randomUUID()+".pdf";
 const {error:uploadError}=await supabase.storage.from(bucket).upload(path,bytes,{contentType:"application/pdf",upsert:false});
 if(uploadError)redirect("/instructor/courses/"+courseId+"/assessments/"+assessmentId+"?error="+notice("Template upload failed. Please retry."));
 const {data:updatedAssessment,error:updateError}=await supabase.from("assessments").update({template_storage_path:path,template_original_filename:file.name.slice(0,255),updated_at:new Date().toISOString()}).eq("id",assessmentId).eq("course_id",courseId).eq("status",assessment.status).select("id").maybeSingle();
 if(updateError||!updatedAssessment){await supabase.storage.from(bucket).remove([path]);redirect("/instructor/courses/"+courseId+"/assessments/"+assessmentId+"?error="+notice("Template could not be attached to the assessment."));}
 if(assessment.template_storage_path)await supabase.storage.from(bucket).remove([assessment.template_storage_path]);
 redirect("/instructor/courses/"+courseId+"/assessments/"+assessmentId+"?notice="+notice("Sample PDF template uploaded and attached to the project assessment."));
}
