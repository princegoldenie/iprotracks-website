"use server";

import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const notice=(s:string)=>encodeURIComponent(s.slice(0,180));

async function requireSuperAdmin(){
 const supabase=await createClient();
 const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user)redirect("/login");
 const {data:profile,error:profileError}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();
 if(profileError||profile?.role!=="super_admin")redirect("/admin");
 return {supabase,user};
}

export async function authorizeCourseGraderAction(formData:FormData){
 const courseId=String(formData.get("courseId")??"");
 const userId=String(formData.get("userId")??"");
 if(!uuid.test(courseId)||!uuid.test(userId))redirect("/admin/grader-authorizations?error="+notice("Select a valid course and staff account."));
 const {supabase,user}=await requireSuperAdmin();
 const {data:target,error:targetError}=await supabase.from("profiles").select("id,role").eq("id",userId).maybeSingle();
 const eligible=["instructor","instructional_designer","academic_admin","admin"].includes(target?.role||"");
 const {data:course,error:courseError}=await supabase.from("courses").select("id").eq("id",courseId).maybeSingle();
 if(targetError||!target||!eligible||courseError||!course)redirect("/admin/grader-authorizations?error="+notice("Only eligible staff accounts can be authorized for an existing course."));
 const {error:saveError}=await supabase.from("grader_authorizations").upsert({user_id:userId,course_id:courseId,status:"active",approved_by:user.id,approved_at:new Date().toISOString(),revoked_at:null,updated_at:new Date().toISOString()},{onConflict:"user_id,course_id"});
 if(saveError)redirect("/admin/grader-authorizations?error="+notice("Authorization could not be saved. Please retry."));
 redirect("/admin/grader-authorizations?notice="+notice("Grader authorization is now active for the selected course."));
}

export async function revokeCourseGraderAction(formData:FormData){
 const courseId=String(formData.get("courseId")??"");
 const userId=String(formData.get("userId")??"");
 if(!uuid.test(courseId)||!uuid.test(userId))redirect("/admin/grader-authorizations?error="+notice("Invalid grader authorization record."));
 const {supabase}=await requireSuperAdmin();
 const {data,error}=await supabase.from("grader_authorizations").update({status:"revoked",revoked_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("user_id",userId).eq("course_id",courseId).eq("status","active").select("id").maybeSingle();
 if(error||!data)redirect("/admin/grader-authorizations?error="+notice("The active authorization could not be revoked."));
 redirect("/admin/grader-authorizations?notice="+notice("Grader authorization has been revoked."));
}
