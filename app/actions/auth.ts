"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
const msg=(s:string)=>encodeURIComponent(s.slice(0,180));
export async function loginAction(formData:FormData){
 const email=String(formData.get("email")??"").trim().toLowerCase(),password=String(formData.get("password")??"");
 if(!email.includes("@")||!password)redirect("/login?error="+msg("Enter a valid email and password."));
 const supabase=await createClient();const {error}=await supabase.auth.signInWithPassword({email,password});
 if(error)redirect("/login?error="+msg("Sign in failed. Check your details and try again."));
 const nextPath=String(formData.get("next")??"");
 redirect(/^\\/courses\\/[0-9a-f-]{36}$/i.test(nextPath)?nextPath:"/dashboard");
}
export async function signupAction(formData:FormData){
 const fullName=String(formData.get("fullName")??"").trim(),email=String(formData.get("email")??"").trim().toLowerCase(),password=String(formData.get("password")??"");
 const courseId=String(formData.get("courseId")??"");
 const nextPath=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(courseId)?"/courses/"+courseId:"";
 if(fullName.length<2||!email.includes("@")||password.length<8)redirect("/signup?error="+msg("Provide your name, valid email, and password of at least 8 characters."));
 const supabase=await createClient();const {error}=await supabase.auth.signUp({email,password,options:{data:{full_name:fullName}}});
 if(error)redirect("/signup?error="+msg("We could not create your account. Check details or try signing in."));
 redirect("/login?notice="+msg("Registration submitted. Check your email if verification is enabled.")+(nextPath?"&next="+encodeURIComponent(nextPath):""));
}
export async function logoutAction(){const supabase=await createClient();await supabase.auth.signOut();redirect("/login");}