"use server";

import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";

const message=(value:string)=>encodeURIComponent(value.slice(0,180));
const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function issueCertificateAction(formData:FormData){
 const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();if(error||!user)redirect("/login");
 const courseId=String(formData.get("courseId")??"");if(!uuidPattern.test(courseId))redirect("/dashboard");
 const {data:certificateId,error:issueError}=await supabase.rpc("issue_course_certificate",{target_course_id:courseId});
 if(issueError||!certificateId)redirect("/learning/"+courseId+"?error="+message(issueError?.message||"Certificate eligibility could not be confirmed."));
 redirect("/certificates/"+certificateId);
}
