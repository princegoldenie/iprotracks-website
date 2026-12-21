"use server";

import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";

const message=(value:string)=>encodeURIComponent(value.slice(0,180));
const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function issueCertificateAction(formData:FormData){
 const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();if(error||!user)redirect("/login");
 const courseId=String(formData.get("courseId")??"");if(!uuidPattern.test(courseId))redirect("/dashboard");
 const {data:finalProject,error:finalProjectError}=await supabase.from("assessments").select("id").eq("course_id",courseId).eq("status","published").is("module_id",null).eq("assessment_type","project").limit(1).maybeSingle();
 if(finalProjectError||!finalProject)redirect("/learning/"+courseId+"?error="+message("Academic staff must publish a final course project assessment before a completion certificate can be issued."));
 const {data:certificateId,error:issueError}=await supabase.rpc("issue_course_certificate",{target_course_id:courseId});
 if(issueError||!certificateId)redirect("/learning/"+courseId+"?error="+message(issueError?.message||"Certificate eligibility could not be confirmed."));
 redirect("/certificates/"+certificateId);
}

export async function revokeCertificateAction(formData:FormData){
 const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();if(error||!user)redirect("/login");
 const certificateId=String(formData.get("certificateId")??"");const revocationNote=String(formData.get("revocationNote")??"").trim();
 if(!uuidPattern.test(certificateId))redirect("/admin/certificates");
 if(revocationNote.length<5||revocationNote.length>2000)redirect("/admin/certificates?error="+message("Provide a clear revocation reason (5–2,000 characters)."));
 const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();
 if(!profile||!["academic_admin","admin","super_admin"].includes(profile.role))redirect("/dashboard");
 const {data:revoked,error:revokeError}=await supabase.rpc("revoke_course_certificate",{target_certificate_id:certificateId,revocation_note:revocationNote});
 if(revokeError||!revoked)redirect("/admin/certificates?error="+message("Certificate revocation failed. Confirm the certificate is currently issued."));
 redirect("/admin/certificates?notice="+message("Certificate revoked and its verification status updated."));
}
