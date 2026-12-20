"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
const msg=(s:string)=>encodeURIComponent(s.slice(0,180));
export async function loginAction(formData:FormData){
 const email=String(formData.get("email")??"").trim().toLowerCase(),password=String(formData.get("password")??"");
 if(!email.includes("@")||!password)redirect("/login?error="+msg("Enter a valid email and password."));
 const supabase=await createClient();const {error}=await supabase.auth.signInWithPassword({email,password});
 if(error)redirect("/login?error="+msg("Sign in failed. Check your details and try again."));
 redirect("/dashboard");
}
export async function signupAction(formData:FormData){
 const fullName=String(formData.get("fullName")??"").trim(),email=String(formData.get("email")??"").trim().toLowerCase(),password=String(formData.get("password")??"");
 if(fullName.length<2||!email.includes("@")||password.length<8)redirect("/signup?error="+msg("Provide your name, valid email, and password of at least 8 characters."));
 const supabase=await createClient();const {error}=await supabase.auth.signUp({email,password,options:{data:{full_name:fullName}}});
 if(error)redirect("/signup?error="+msg("We could not create your account. Check details or try signing in."));
 redirect("/login?notice="+msg("Registration submitted. Check your email if verification is enabled."));
}
export async function logoutAction(){const supabase=await createClient();await supabase.auth.signOut();redirect("/login");}