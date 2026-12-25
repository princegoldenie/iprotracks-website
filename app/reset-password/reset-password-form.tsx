"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/database";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";

let supabaseClient:ReturnType<typeof createBrowserClient>|null=null;
function getSupabaseClient(){const url=process.env.NEXT_PUBLIC_SUPABASE_URL;const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;if(!url||!key)throw new Error("Supabase browser configuration is missing.");if(!supabaseClient)supabaseClient=createBrowserClient<Database>(url,key);return supabaseClient;}

export default function ResetPasswordForm(){
 const router=useRouter();const [ready,setReady]=useState(false);const [error,setError]=useState("");const [loading,setLoading]=useState(false);
 useEffect(()=>{
  let subscription:{unsubscribe:()=>void}|undefined;
  try{const client=getSupabaseClient();const {data}=client.auth.onAuthStateChange((event:AuthChangeEvent,session:Session|null)=>{
   if((event==="PASSWORD_RECOVERY"||event==="INITIAL_SESSION")&&session){setReady(true);setError("");}
   else if(event==="INITIAL_SESSION"&&!session){setError("This recovery link is invalid or expired. Request a new password-reset link.");}
  });subscription=data.subscription;}catch{queueMicrotask(()=>setError("Supabase browser configuration is missing. Please contact the academy administrator."));}
  return ()=>subscription?.unsubscribe();
 },[]);
 async function submit(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();setError("");setLoading(true);
  const data=new FormData(event.currentTarget);const password=String(data.get("password")??"");const confirm=String(data.get("confirmPassword")??"");
  if(password.length<8){setError("Your password must contain at least 8 characters.");setLoading(false);return;}
  if(password!==confirm){setError("The passwords do not match.");setLoading(false);return;}
  let client:ReturnType<typeof createBrowserClient>;try{client=getSupabaseClient();}catch{setError("Supabase browser configuration is missing. Please contact the academy administrator.");setLoading(false);return;}
  const {error:authError}=await client.auth.updateUser({password});
  setLoading(false);
  if(authError){setError("Password could not be updated. Request a fresh recovery link and try again.");return;}
  router.push("/login?notice="+encodeURIComponent("Your password has been updated. Sign in with your new password."));
  router.refresh();
 }
 return <div className="auth-form-card"><div className="eyebrow eyebrow-dark">SECURE ACCOUNT RECOVERY</div><h2>Set a new password</h2><p className="auth-subtitle">Choose a strong password of at least 8 characters.</p>{error&&<div className="auth-alert error" role="alert">{error}</div>}<form className="auth-form" onSubmit={submit}><label>New password<input name="password" type="password" autoComplete="new-password" minLength={8} required disabled={!ready||loading} placeholder="At least 8 characters"/></label><label>Confirm new password<input name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required disabled={!ready||loading} placeholder="Re-enter your password"/></label><button className="button-primary" type="submit" disabled={!ready||loading}>{loading?"Updating password…":"Update password"} <span>↗</span></button></form><p className="auth-footnote"><a href="/forgot-password">Request another recovery link</a></p></div>;
}
