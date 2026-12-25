"use client";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {generateAndSaveModuleContentAction} from "@/app/actions/ai-course-creator";

export default function ModuleContentGenerator({courseId,moduleId,moduleTitle}:{courseId:string;moduleId:string;moduleTitle:string}){
 const router=useRouter();const [busy,setBusy]=useState(false);const [elapsed,setElapsed]=useState(0);const [error,setError]=useState("");const [notice,setNotice]=useState("");\n useEffect(()=>{if(!busy)return;const timer=window.setInterval(()=>setElapsed((seconds)=>seconds+1),1000);return ()=>window.clearInterval(timer);},[busy]);
 async function submit(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();setBusy(true);setElapsed(0);setError("");setNotice("");
  const result=await generateAndSaveModuleContentAction(new FormData(event.currentTarget));setBusy(false);
  if(!result.ok){setError(result.error);return;}
  setNotice(result.created+" lesson drafts saved to "+moduleTitle+". They remain unpublished pending review.");router.refresh();
 }
 return <section className="authoring-panel" style={{marginTop:"1rem"}}>
  <div className="panel-eyebrow">ICC · MODULE CONTENT PRODUCTION</div><h3>Generate student-facing lessons</h3>
  <p className="panel-description">Develop the outline into complete learner-facing lessons with explanations, worked examples, guided and independent practice, knowledge checks, and takeaways. Generation saves lesson drafts only; existing developed lessons are protected.</p>
  {error&&<div className="auth-alert error" role="alert">{error}</div>}{notice&&<div className="auth-alert" role="status">{notice}</div>}
  <form className="authoring-form" onSubmit={submit}>
   <input type="hidden" name="courseId" value={courseId}/><input type="hidden" name="moduleId" value={moduleId}/>
   <label>Upload course specification PDF/DOCX (max 5 MB)<input type="file" name="sourceFile" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"/></label>
   <label>Paste the approved specification excerpt for this module<textarea name="sourceBrief" rows={6} maxLength={4000} placeholder="Include module outcomes, topics, sequence, practical work and CLST/course development requirements. This excerpt is required if no file is uploaded."/></label>
   <p className="ai-form-hint">For best fidelity, paste the specific module’s blueprint section. Imported files are processed server-side; scanned PDFs without selectable text are not supported.</p>
   <button className="button-primary" type="submit" disabled={busy}>{busy?`Producing full lessons… ${Math.floor(elapsed/60)}:${String(elapsed%60).padStart(2,"0")} elapsed`:"Generate and save full lesson drafts"}</button>
  </form>
 </section>;
}
