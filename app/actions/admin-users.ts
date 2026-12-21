"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const allowedRoles=["student","instructor","instructional_designer","academic_admin","admin","super_admin"];
const message=(value:string)=>encodeURIComponent(value.slice(0,180));
const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function requireSuperAdmin(){
 const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();if(error||!user)redirect("/login");
 const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();if(!profile||profile.role!=="super_admin")redirect("/admin");
 return {supabase,user};
}

export async function updateProfileRoleAction(formData:FormData){
 const {supabase,user}=await requireSuperAdmin();
 const profileId=String(formData.get("profileId")??"");
 const role=String(formData.get("role")??"");
 if(!uuidPattern.test(profileId)||!allowedRoles.includes(role))redirect("/admin/users?error="+message("Choose a valid member and role."));
 if(profileId===user.id)redirect("/admin/users?error="+message("For safety, you cannot change your own super-administrator role."));
 const {data:target}=await supabase.from("profiles").select("id,role").eq("id",profileId).maybeSingle();
 if(!target)redirect("/admin/users?error="+message("Member profile was not found."));
 const {data,error}=await supabase.from("profiles").update({role,updated_at:new Date().toISOString()}).eq("id",profileId).select("id").maybeSingle();
 if(error||!data)redirect("/admin/users?error="+message("Role update failed. Confirm your super-admin access."));
 redirect("/admin/users?notice="+message("Member role updated to "+role.replace("_"," ")+"."));
}
