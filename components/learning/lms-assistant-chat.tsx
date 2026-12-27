"use client";

import { useState } from "react";

type Message={role:"user"|"assistant";content:string};
type Course={id:string;title:string};

export default function LmsAssistantChat({courses,role}:{courses:Course[];role:string}){
 const [courseId,setCourseId]=useState(courses[0]?.id||"");
 const [messages,setMessages]=useState<Message[]>([]);
 const [draft,setDraft]=useState("");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 async function send(){
  const content=draft.trim();
  if(!content||busy||!courseId)return;
  const next=[...messages,{role:"user" as const,content}];
  setMessages(next);setDraft("");setError("");setBusy(true);
  try{
   const response=await fetch("/api/lms-assistant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({courseId,messages:next.slice(-8).map(message=>({...message,content:message.content.slice(0,1800)}))})});
   const data=await response.json();
   if(!response.ok)throw new Error(data.error||"Assistant unavailable.");
   setMessages([...next,{role:"assistant",content:data.answer}]);
  }catch(e){setError(e instanceof Error?e.message:"Request failed.");}
  finally{setBusy(false);}
 }
 return <section className="lms-ai-chat">
  <div className="lms-ai-toolbar"><label htmlFor="assistant-course">Course context</label><select id="assistant-course" value={courseId} onChange={e=>{setCourseId(e.target.value);setMessages([]);setError("");}}>{courses.map(course=><option value={course.id} key={course.id}>{course.title}</option>)}</select><span>{role.replaceAll("_"," ")}</span></div>
  <div className="lms-ai-messages" aria-live="polite">{messages.length===0?<div className="lms-ai-welcome"><strong>How can I support your learning or course work?</strong><p>Ask about the selected course’s approved lesson material. The assistant will use that course context.</p><div className="lms-ai-suggestions">{["Explain a key concept from this course","Help me make a study plan","Summarize the main ideas"].map(s=><button key={s} type="button" onClick={()=>setDraft(s)}>{s}</button>)}</div></div>:messages.map((m,i)=><article className={"lms-ai-message lms-ai-"+m.role} key={i}><small>{m.role==="user"?"YOU":"IPROTRACKS ASSISTANT"}</small><p>{m.content}</p></article>)}{busy&&<div className="lms-ai-working">Assistant is thinking…</div>}</div>
  {error&&<div className="auth-alert error" role="alert">{error}</div>}
  <form className="lms-ai-compose" onSubmit={e=>{e.preventDefault();void send();}}><textarea value={draft} onChange={e=>setDraft(e.target.value)} maxLength={1800} rows={3} placeholder="Ask your course assistant…" disabled={busy||!courseId}/><button type="submit" disabled={busy||!draft.trim()||!courseId}>{busy?"Working…":"Send message"}</button></form>
  <p className="lms-ai-disclaimer">AI responses can be inaccurate. It supports learning and academic work but does not approve courses, finalize grades, or replace your academic team.</p>
 </section>;
}
