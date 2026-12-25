"use client";

import {useEffect,useState} from "react";
import {generateCourseOutlineAction,saveAiCourseDraftAction} from "@/app/actions/ai-course-creator";

type Props={configured:boolean;providerName:"Gemini"|"Groq";privacyNote:string;initialError?:string};
export default function AiCourseCreatorForm({configured,providerName,privacyNote,initialError}:Props){
 const [draftJson,setDraftJson]=useState("");
 const [sourceBrief,setSourceBrief]=useState("");
 const [error,setError]=useState(initialError||"");
 const [notice,setNotice]=useState("");
 const [generating,setGenerating]=useState(false);
 const [elapsedSeconds,setElapsedSeconds]=useState(0);
 useEffect(()=>{if(!generating)return;setElapsedSeconds(0);const timer=setInterval(()=>setElapsedSeconds((s)=>s+1),1000);return()=>clearInterval(timer);},[generating]);
 async function handleGenerate(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();setGenerating(true);setError("");setNotice("");setElapsedSeconds(0);
  const formData=new FormData(event.currentTarget);
  try{
   const result=await generateCourseOutlineAction(formData);
   if(!result.ok){setError(result.error);return;}
   setDraftJson(JSON.stringify(result.draft,null,2));
   setNotice("Outline generated successfully. Review and edit the JSON draft before saving it to your course workspace.");
  }catch{
   setError("The server connection was interrupted before ICC returned a result. Your course brief is still on this page. No course draft was saved. Please retry once; if it fails again, do not refresh or re-enter the brief—send IPPN support this exact message and the time of the attempt.");
  }finally{
   setGenerating(false);
  }
 }
 return <div className="ai-course-creator-form-wrap">
  {!configured&&<div className="auth-alert ai-config-alert" role="status"><strong>{providerName} AI setup is still required.</strong><p>The selected provider API key is not configured for this deployment. Store it in Vercel environment variables (GEMINI_API_KEY or GROQ_API_KEY), never in this form or client-side code.</p></div>}
  <div className="ai-privacy-notice" role="note"><strong>AI provider data privacy</strong><p>{privacyNote}</p></div>
  {error&&<div className="auth-alert error" role="alert">{error}</div>}
  {notice&&<div className="auth-alert" role="status">{notice}</div>}
  <form className="authoring-form ai-course-prompt-form" onSubmit={handleGenerate}>
   <div className="panel-eyebrow">COURSE DESIGN BRIEF</div>
   <label>Course topic<input name="topic" minLength={3} maxLength={300} required placeholder="e.g. Practical Digital Marketing for Small Businesses"/></label>
   <label>Target learners<input name="audience" minLength={3} maxLength={500} required placeholder="e.g. Beginners, entrepreneurs, and working professionals"/></label>
   <div className="form-two-columns"><label>Course level<select name="level" defaultValue="Beginner"><option>Beginner</option><option>Intermediate</option><option>Advanced</option><option>Mixed level</option></select></label><label>Estimated learning hours<input name="durationHours" type="number" min={1} max={2000} defaultValue={20} required/></label></div>
   <label>Course purpose and goals<textarea name="purpose" rows={4} minLength={10} maxLength={1500} required placeholder="What practical capability should learners gain? What should they be able to do after this course?"/></label>
   <label>Upload course specification (PDF or DOCX, max 5 MB)<input type="file" name="sourceFile" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"/></label><p className="ai-form-hint">PDF/DOCX text is extracted securely on the server. Scanned PDFs without a readable text layer are not supported yet.</p><label>Import reference text file (TXT or Markdown)<input type="file" accept=".txt,.md,text/plain,text/markdown" onChange={async(event)=>{const file=event.currentTarget.files?.[0];if(!file)return;if(file.size>4000){setError("Reference file is larger than 4 KB. Please trim the text or paste a shorter brief.");return;}try{const text=await file.text();if(text.length>4000){setError("Reference file text exceeds 4,000 characters. Please trim it before using.");return;}setSourceBrief(text);setError("");setNotice("Reference text imported from "+file.name+".");}catch{setError("This text file could not be read in the browser.");}}}/></label>
  <label>Reference material / specification text (optional)<textarea name="sourceBrief" rows={8} maxLength={4000} value={sourceBrief} onChange={(event)=>setSourceBrief(event.target.value)} placeholder="Paste key requirements, syllabus notes, or the relevant text from your reference document. Avoid confidential or personal data."/></label>
   <p className="ai-form-hint">This build accepts pasted reference text, TXT/Markdown imports, and server-side PDF/DOCX text extraction.</p>
   <button className="button-primary ai-generate-button" type="submit" disabled={!configured||generating}>{generating?"Generating course outline…":"Generate course outline"} <span>{generating?"…":"✦"}</span></button>
   {generating&&<section className="ai-generation-progress" role="status" aria-live="polite"><div className="ai-generation-progress-heading"><strong>{elapsedSeconds>=100?"Still waiting for the AI provider":"AI is preparing your course outline"}</strong><span>{elapsedSeconds}s elapsed</span></div><div className="ai-generation-progress-track" aria-label="Generation in progress"><span/></div><p>{elapsedSeconds>=100?"This is taking longer than the expected 90-second provider window. The request has not returned a result yet; it may be delayed or stalled. Keep this page open a little longer. If it does not finish, check the Vercel function logs before retrying. Nothing is saved until a valid outline is returned and you explicitly save it.":"Your brief and uploaded specification are being processed. Provider requests can take up to 90 seconds. The animated bar indicates that the request is pending; it is not a completion percentage because the AI provider does not report progress. Please keep this page open."}</p></section>}
  </form>
  {draftJson&&<section className="authoring-panel ai-draft-review-panel"><div className="panel-eyebrow">AI OUTPUT · HUMAN REVIEW REQUIRED</div><h2>Review the generated draft</h2><p className="panel-description">Edit the JSON before saving. The draft is not published, learners cannot access it, and it still requires academic review.</p><form className="authoring-form" action={saveAiCourseDraftAction}><label>Course outline JSON<textarea className="ai-json-editor" name="draftJson" value={draftJson} onChange={(event)=>setDraftJson(event.target.value)} rows={24} maxLength={250000} required/></label><div className="ai-draft-actions"><button className="button-primary" type="submit">Save as course draft <span>↗</span></button><button className="button-quiet" type="button" onClick={()=>{setDraftJson("");setNotice("");setError("");}}>Clear generated draft</button></div></form></section>}
 </div>;
}
