import Link from "next/link";
import {redirect,notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import DownloadModuleHandbookButton from "./download-button";

type Props={params:Promise<{courseId:string;moduleId:string}>};
function renderContent(content:string){
 return content.split("\n").map((line,index)=>{
  const value=line.trim();
  if(!value)return <div className="handbook-space" key={index}/>;
  if(/^###\s+/.test(value))return <h3 className="handbook-subheading" key={index}>{value.replace(/^###\s+/,"")}</h3>;
  if(/^##\s+/.test(value))return <h2 className="handbook-heading" key={index}>{value.replace(/^##\s+/,"")}</h2>;
  if(/^#\s+/.test(value))return <h2 className="handbook-heading" key={index}>{value.replace(/^#\s+/,"")}</h2>;
  if(/^[-*]\s+/.test(value))return <p className="handbook-bullet" key={index}>• {value.replace(/^[-*]\s+/,"")}</p>;
  if(/^\d+[.)]\s+/.test(value))return <p className="handbook-bullet" key={index}>{value}</p>;
  return <p className="handbook-paragraph" key={index}>{value}</p>;
 });
}
export default async function ModuleHandbookPage({params}:Props){
 const {courseId,moduleId}=await params;
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
 if(!uuid.test(courseId)||!uuid.test(moduleId))notFound();
 const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();if(error||!user)redirect("/login");
 const {data:enrollment}=await supabase.from("enrollments").select("id,status").eq("user_id",user.id).eq("course_id",courseId).maybeSingle();
 if(!enrollment||!["active","completed"].includes(enrollment.status))redirect("/courses/"+courseId+"?error="+encodeURIComponent("An active enrollment is required to access module handbooks."));
 const {data:course}=await supabase.from("courses").select("id,title,status").eq("id",courseId).maybeSingle();if(!course)notFound();
 const {data:module}=await supabase.from("course_modules").select("id,title,description,order_number").eq("id",moduleId).eq("course_id",courseId).maybeSingle();if(!module)notFound();
 const {data:lessons,error:lessonError}=await supabase.from("lessons").select("id,title,description,content,order_number,status").eq("course_id",courseId).eq("module_id",moduleId).in("status",["approved","published"]).order("order_number",{ascending:true});
 if(lessonError)notFound();if(!lessons?.length)notFound();
 return <main className="module-handbook-shell"><nav className="module-handbook-toolbar"><Link className="header-cta" href={"/learning/"+courseId}>Back to course</Link><DownloadModuleHandbookButton/></nav><article className="module-handbook-document"><header className="module-handbook-cover"><div className="handbook-brand">IPPN GLOBAL ACADEMY <span>· iProTracks</span></div><div className="handbook-rule"/><p className="handbook-kicker">STUDENT LEARNING HANDBOOK</p><h1>{module.title}</h1><p className="handbook-course-title">{course.title}</p><p className="handbook-module-number">MODULE {String(module.order_number).padStart(2,"0")}</p>{module.description&&<p className="handbook-module-description">{module.description}</p>}<div className="handbook-rule handbook-rule-bottom"/><p className="handbook-tagline">Learn Anytime Anywhere - While Earning</p></header><section className="handbook-contents"><h2>In this module</h2><p>{lessons.length} lesson{lessons.length===1?"":"s"} · Structured learning, practical application, and reflection</p><ol>{lessons.map((lesson)=><li key={lesson.id}>{lesson.title}</li>)}</ol></section>{lessons.map((lesson,index)=><section className="handbook-lesson" key={lesson.id}><div className="handbook-lesson-kicker">LESSON {String(index+1).padStart(2,"0")}</div><h1>{lesson.title}</h1>{lesson.description&&<p className="handbook-lesson-description">{lesson.description}</p>}<div className="handbook-lesson-content">{renderContent(lesson.content||"")}</div></section>)}<footer className="module-handbook-footer"><div className="handbook-rule"/><strong>IPPN GLOBAL ACADEMY</strong><p>Blazing The Trail</p><small>Student learning material · {course.title} · Module {module.order_number}</small></footer></article></main>;
}
