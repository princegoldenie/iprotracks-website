import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LmsAssistantChat from "@/components/learning/lms-assistant-chat";
import { logoutAction } from "@/app/actions/auth";

export default async function LmsAssistantPage(){
 const supabase=await createClient();
 const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user)redirect("/login");
 const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();
 const role=profile?.role||"student";
 let courses:{id:string;title:string}[]=[];
 if(role==="student"){
  const {data:enrollments}=await supabase.from("enrollments").select("course_id,courses(id,title)").eq("user_id",user.id).in("status",["active","completed"]);
  courses=(enrollments||[]).map((e)=>e.courses as unknown as {id:string;title:string}|null).filter((c):c is {id:string;title:string}=>Boolean(c));
 }else if(role==="instructor"||role==="instructional_designer"){
  const [{data:owned},{data:authorizations}]=await Promise.all([
   supabase.from("courses").select("id,title").eq("instructor_id",user.id),
   supabase.from("grader_authorizations").select("course_id").eq("user_id",user.id).eq("status","active").is("revoked_at",null)
  ]);
  const courseIds=Array.from(new Set([...(owned||[]).map(course=>course.id),...(authorizations||[]).map(authorization=>authorization.course_id)]));
  const {data:accessibleCourses}=courseIds.length?await supabase.from("courses").select("id,title").in("id",courseIds).order("title"):{data:[]};
  courses=accessibleCourses||[];
 }else if(["academic_admin","admin","super_admin"].includes(role)){
  const {data}=await supabase.from("courses").select("id,title").order("title").limit(100);
  courses=data||[];
 }else redirect("/dashboard");
 return <main className="workspace learner-workspace"><header className="workspace-header"><Link className="brand" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>iProTracks assistant</small></span></Link><div className="workspace-header-actions"><Link className="header-cta" href="/dashboard">My workspace</Link><Link className="header-cta" href="/help">Help centre</Link><form action={logoutAction}><button className="header-cta" type="submit">Sign out</button></form></div></header><section className="workspace-content"><div className="eyebrow eyebrow-dark">IPPN GLOBAL ACADEMY · AI SUPPORT</div><h1>LMS Assistant</h1><p className="workspace-intro">A role-aware AI assistant grounded in selected approved course material. It supports learning and course work while academic decisions remain with authorized staff.</p>{courses.length?<LmsAssistantChat courses={courses} role={role}/>:<div className="catalog-empty"><h2>No course context available</h2><p>Enroll in a course or ask your academic team to grant course access before using the assistant.</p><Link className="button-primary" href="/courses">Explore courses <span>↗</span></Link></div>}</section></main>;
}
