"use client";

import {useEffect,useState} from "react";
import {generateCourseOutlineAction,saveAiCourseDraftAction} from "@/app/actions/ai-course-creator";
import {generateModulePhaseAction} from "@/app/actions/ai-course-phase";

type Props={userId:string;configured:boolean;providerName:"Gemini"|"Groq";privacyNote:string;initialError?:string};
type LessonDraft={title:string;description:string;order_number:number;content?:string;[key:string]:unknown};
type ModuleDraft={title:string;description:string;lessons:LessonDraft[];[key:string]:unknown};
type AssessmentDraft={module_order_number?:number;[key:string]:unknown};
type CourseDraft={modules:ModuleDraft[];assessments:AssessmentDraft[];[key:string]:unknown};
function isRecord(value:unknown):value is Record<string,unknown>{return Boolean(value)&&typeof value==="object"&&!Array.isArray(value);}
function isCourseDraft(value:unknown):value is CourseDraft{
 if(!isRecord(value)||!Array.isArray(value.modules)||!Array.isArray(value.assessments))return false;
 const modulesValid=value.modules.every(module=>isRecord(module)&&typeof module.title==="string"&&typeof module.description==="string"&&Array.isArray(module.lessons)&&module.lessons.every(lesson=>isRecord(lesson)&&typeof lesson.title==="string"&&typeof lesson.description==="string"&&Number.isInteger(lesson.order_number)));
 const assessmentsValid=value.assessments.every(assessment=>isRecord(assessment));
 return modulesValid&&assessmentsValid;
}
function parseCourseDraft(raw:string):CourseDraft|null{try{const value:unknown=JSON.parse(raw);return isCourseDraft(value)?value:null;}catch{return null;}}
export default function AiCourseCreatorForm({userId,configured,providerName,privacyNote,initialError}:Props){
 const storageKey="iprotracks-icc-course-draft:"+userId;
 const [draftJson,setDraftJson]=useState("");const [sourceBrief,setSourceBrief]=useState("");const [error,setError]=useState(initialError||"");const [notice,setNotice]=useState("");const [generating,setGenerating]=useState(false);const [phaseGenerating,setPhaseGenerating]=useState(false);const [savingDraft,setSavingDraft]=useState(false);const [phaseIndex,setPhaseIndex]=useState(0);const [completedPhases,setCompletedPhases]=useState(0);
 const [phaseContext,setPhaseContext]=useState<{topic:string;audience:string;level:string;purpose:string;sourceBrief:string}|null>(null);const [draftRestored,setDraftRestored]=useState(false);
 // Browser-only draft restoration is intentional hydration from localStorage.
 // eslint-disable-next-line react-hooks/set-state-in-effect
 useEffect(()=>{try{const saved=window.localStorage.getItem(storageKey);if(saved){const parsed=JSON.parse(saved) as {draftJson?:string;sourceBrief?:string;phaseIndex?:number;completedPhases?:number;phaseContext?:{topic:string;audience:string;level:string;purpose:string;sourceBrief:string}|null};if(typeof parsed.draftJson==="string")setDraftJson(parsed.draftJson);if(typeof parsed.sourceBrief==="string")setSourceBrief(parsed.sourceBrief);if(Number.isInteger(parsed.phaseIndex)&&Number(parsed.phaseIndex)>=0)setPhaseIndex(Number(parsed.phaseIndex));if(Number.isInteger(parsed.completedPhases)&&Number(parsed.completedPhases)>=0)setCompletedPhases(Number(parsed.completedPhases));if(parsed.phaseContext&&typeof parsed.phaseContext.topic==="string")setPhaseContext(parsed.phaseContext);}}catch{}finally{setDraftRestored(true);}},[storageKey]);
 useEffect(()=>{if(!draftRestored)return;try{if(draftJson.trim())window.localStorage.setItem(storageKey,JSON.stringify({draftJson,sourceBrief,phaseIndex,completedPhases,phaseContext,savedAt:new Date().toISOString()}));else window.localStorage.removeItem(storageKey);}catch{/* The draft remains available in editor state if browser storage is unavailable. */}},[draftJson,sourceBrief,phaseIndex,completedPhases,phaseContext,draftRestored,storageKey]);
 const emptyDraft:CourseDraft={modules:[],assessments:[]};const previewDraft=parseCourseDraft(draftJson)||emptyDraft;
 async function handleGenerate(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();setGenerating(true);setError("");setNotice("");
  const formData=new FormData(event.currentTarget);
  try{
   const result=await generateCourseOutlineAction(formData);
   if(!result.ok){setError(result.error);return;}
   setDraftJson(JSON.stringify(result.draft,null,2));
   setPhaseContext({topic:String(formData.get("topic")||""),audience:String(formData.get("audience")||""),level:String(formData.get("level")||""),purpose:String(formData.get("purpose")||""),sourceBrief:result.sourceMaterial||String(formData.get("sourceBrief")||"")});
   setPhaseIndex(0);setCompletedPhases(0);
   setNotice("Course blueprint created. Continue through the module phases to expand lesson content and generate each module's quiz and practical project assessment. Review before saving.");
  }catch{
   setError("The course blueprint request could not be completed. Check your connection and AI provider configuration, then retry.");
  }finally{setGenerating(false);}
 }
 async function handleContinuePhase(){
  if(!phaseContext||!draftJson)return;
  let draft:CourseDraft;
  try{const parsed:unknown=JSON.parse(draftJson);if(!isCourseDraft(parsed))throw new Error("Invalid draft shape");draft=parsed;}
  catch{setError("Draft JSON is invalid or incomplete. Correct it before continuing.");return;}
  if(!Array.isArray(draft.modules)||phaseIndex>=draft.modules.length){setNotice("All module phases are complete. Review the full draft and save it when ready.");return;}
  const selected=draft.modules[phaseIndex];
  setPhaseGenerating(true);setError("");setNotice("");
  try{
   const phaseForm=new FormData();
   phaseForm.set("topic",phaseContext.topic);phaseForm.set("audience",phaseContext.audience);phaseForm.set("level",phaseContext.level);phaseForm.set("purpose",phaseContext.purpose);phaseForm.set("sourceBrief",phaseContext.sourceBrief);phaseForm.set("moduleOrder",String(phaseIndex+1));
   phaseForm.set("moduleSpec",JSON.stringify({title:selected.title,description:selected.description,lessons:selected.lessons.map((lesson)=>({title:lesson.title,description:lesson.description,order_number:lesson.order_number}))}));
   const result=await generateModulePhaseAction(phaseForm);
   if(!result.ok){setError(result.error);return;}
   selected.lessons=selected.lessons.map((lesson,index)=>({...lesson,...result.module.lessons[index]}));
   const linkedOrder=phaseIndex+1;
   draft.assessments=[...draft.assessments.filter((assessment)=>assessment.module_order_number!==linkedOrder),...result.module.assessments.map((assessment)=>({...assessment,module_order_number:linkedOrder}))];
   setDraftJson(JSON.stringify(draft,null,2));setCompletedPhases(phaseIndex+1);setPhaseIndex(phaseIndex+1);
   setNotice("Module "+linkedOrder+" of "+draft.modules.length+" completed. Lesson content has been expanded and its module quiz and practical project assessment are included. Continue to the next phase when ready.");
  }catch{
   setError("Module generation could not be completed. Your existing draft and completed phases are preserved. Check provider configuration and retry.");
  }finally{setPhaseGenerating(false);}
 }
 const moduleCount=previewDraft.modules.length;
 return <div className="ai-course-creator-form-wrap">
  {!configured&&<div className="auth-alert ai-config-alert" role="status"><strong>{providerName} AI setup is still required.</strong><p>The selected provider API key is not configured for this deployment. Store it in Vercel environment variables (GEMINI_API_KEY or GROQ_API_KEY), never in this form or client-side code.</p></div>}
  <div className="ai-privacy-notice" role="note"><strong>AI provider data privacy</strong><p>{privacyNote}</p></div>{error&&<div className="auth-alert error" role="alert">{error}</div>}{notice&&<div className="auth-alert" role="status">{notice}</div>}
  <form className="authoring-form ai-course-prompt-form" onSubmit={handleGenerate}>
   <div className="panel-eyebrow">COURSE DESIGN BRIEF</div><label>Course topic<input name="topic" minLength={3} maxLength={300} required placeholder="e.g. Practical Digital Marketing for Small Businesses"/></label><label>Target learners<input name="audience" minLength={3} maxLength={500} required placeholder="e.g. Beginners, entrepreneurs, and working professionals"/></label>
   <div className="form-two-columns"><label>Course level<select name="level" defaultValue="Beginner"><option>Beginner</option><option>Intermediate</option><option>Advanced</option><option>Mixed level</option></select></label><label>Course code (optional)<input name="courseCode" maxLength={40} placeholder="e.g. IL2E/PFT-BAS"/></label></div><div className="form-two-columns"><label>Estimated duration<input name="durationValue" type="number" min={1} max={2000} defaultValue={20} required/></label><label>Duration unit<select name="durationUnit" defaultValue="hours"><option value="hours">Hours</option><option value="days">Days</option><option value="weeks">Weeks</option></select></label></div>
   <label>Course purpose and goals<textarea name="purpose" rows={4} minLength={10} maxLength={1500} required placeholder="What practical capability should learners gain? What should they be able to do after this course?"/></label>
   <label>Upload course specification (PDF or DOCX, max 5 MB)<input type="file" name="sourceFile" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"/></label><p className="ai-form-hint">PDF/DOCX text is extracted securely on the server. Scanned PDFs without a readable text layer are not supported yet.</p>
   <label>Import reference text file (TXT or Markdown)<input type="file" accept=".txt,.md,text/plain,text/markdown" onChange={async(event)=>{const file=event.currentTarget.files?.[0];if(!file)return;if(file.size>4000){setError("Reference file is larger than 4 KB. Please trim the text or paste a shorter brief.");return;}try{const text=await file.text();if(text.length>4000){setError("Reference file text exceeds 4,000 characters. Please trim it before using.");return;}setSourceBrief(text);setError("");setNotice("Reference text imported from "+file.name+".");}catch{setError("This text file could not be read in the browser.");}}}/></label>
   <label>Reference material / specification text (optional)<textarea name="sourceBrief" rows={8} maxLength={4000} value={sourceBrief} onChange={(event)=>setSourceBrief(event.target.value)} placeholder="Paste key requirements, syllabus notes, or the relevant text from your reference document. Avoid confidential or personal data."/></label><p className="ai-form-hint">This build accepts pasted reference text, TXT/Markdown imports, and server-side PDF/DOCX text extraction.</p>
   <button className="button-primary ai-generate-button" type="submit" disabled={!configured||generating}>{generating?"Generating course blueprint…":"Generate course blueprint"} <span>{generating?"…":"✦"}</span></button>
  </form>
  {draftJson&&<section className="authoring-panel ai-draft-review-panel"><div className="panel-eyebrow">ICC · PHASED COURSE CREATION</div><h2>Course phase progress</h2>
   {phaseIndex<moduleCount?<p className="panel-description">Next: Module {phaseIndex+1} — {previewDraft.modules[phaseIndex]?.title||"Selected module"}. Each Continue action generates full lesson teaching notes plus this module&apos;s quiz and practical project assessment. Completed phases remain in the draft.</p>:<p className="panel-description">All {completedPhases} module phases have been generated. The complete draft is ready for your review; final course-level assessments remain included.</p>}
   <div className="ai-phase-progress" role="progressbar" aria-valuemin={0} aria-valuemax={moduleCount} aria-valuenow={completedPhases}><span style={{width:(moduleCount?completedPhases/moduleCount*100:0)+"%"}}/></div><div className="ai-phase-progress-label"><strong>{completedPhases} / {moduleCount} modules completed</strong><small>{moduleCount?Math.round(completedPhases/moduleCount*100):0}%</small></div>
   {phaseIndex<moduleCount?<button className="button-primary ai-generate-button ai-continue-phase" type="button" onClick={handleContinuePhase} disabled={!configured||phaseGenerating}>{phaseGenerating?"Generating Module "+(phaseIndex+1)+"…":"Continue to Create Module "+(phaseIndex+1)} <span>{phaseGenerating?"…":"→"}</span></button>:<div className="auth-alert" role="status">All module phases completed. Review the JSON draft below, then save it as a course draft.</div>}
   <div className="panel-eyebrow ai-draft-review-eyebrow">AI OUTPUT · HUMAN REVIEW REQUIRED</div><h2>Review the generated draft</h2><p className="panel-description">Edit the JSON before saving. ICC keeps a local browser backup of this draft and phase progress as you work. The draft is not published, learners cannot access it, and it still requires academic review.</p>
   <form className="authoring-form" onSubmit={async(event)=>{event.preventDefault();setSavingDraft(true);setError("");setNotice("");const formData=new FormData(event.currentTarget);try{const result=await saveAiCourseDraftAction(formData);if(result?.ok===false){setError(result.error);setNotice("Your generated draft remains in the editor. Correct the issue or retry Save Draft.");}}catch{setError("The draft could not be saved due to a connection or server error. Your editor content remains available; retry Save Draft.");}finally{setSavingDraft(false);}}}><label>Course outline JSON<textarea className="ai-json-editor" name="draftJson" value={draftJson} onChange={(event)=>setDraftJson(event.target.value)} rows={24} maxLength={250000} required/></label><div className="ai-draft-actions"><button className="button-primary" type="submit" disabled={savingDraft}>{savingDraft?"Saving draft…":"Save as course draft"} <span>{savingDraft?"…":"↗"}</span></button><button className="button-quiet" type="button" onClick={()=>{setDraftJson("");setNotice("");setError("");setPhaseIndex(0);setCompletedPhases(0);setPhaseContext(null);setSourceBrief("");try{window.localStorage.removeItem(storageKey);}catch{}}}>Clear generated draft</button></div></form>
  </section>}
 </div>;
}
