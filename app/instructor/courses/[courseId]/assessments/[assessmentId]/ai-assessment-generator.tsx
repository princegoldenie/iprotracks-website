"use client";

import {useState} from "react";
import {generateAssessmentQuestionsWithAiAction,saveAiAssessmentQuestionsAction} from "@/app/actions/ai-course-creator";

type Props={courseId:string;assessmentId:string;assessmentType:"quiz"|"project"};
type Draft={description:string;questions:{prompt:string;question_type:"multiple_choice"|"short_answer";options:string[];correct_answer:string;points:number;order_number:number;explanation?:string}[]};

export default function AiAssessmentGenerator({courseId,assessmentId,assessmentType}:Props){
 const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [draft,setDraft]=useState<Draft|null>(null);
 async function generate(){setBusy(true);setError("");const fd=new FormData();fd.set("courseId",courseId);fd.set("assessmentId",assessmentId);try{const result=await generateAssessmentQuestionsWithAiAction(fd);if(result.ok)setDraft(result.draft);else setError(result.error);}catch(e){setError(e instanceof Error?e.message:"Generation failed. Please retry.");}finally{setBusy(false);}}
 return <section className="authoring-panel ai-assessment-panel">
  <div className="panel-eyebrow">AI ASSESSMENT BUILDER</div><h2>{draft?"AI-generated preview":"Generate assessment with AI"}</h2>
  <p className="panel-description">Create a fresh {assessmentType==="quiz"?"quiz question set":"practical project prompt and rubric"} aligned to this course, module and its lesson content. Existing questions remain unchanged until you choose to save this preview.</p>
  <button className="button-primary" type="button" disabled={busy} onClick={generate}>{busy?"Generating assessment…":draft?"Generate another version":"Generate with AI"} <span>↗</span></button>
  {busy&&<p role="status" className="panel-description">AI is analyzing the assessment and lesson context. This may take a little while.</p>}
  {error&&<div className="auth-alert error" role="alert">{error}</div>}
  {draft&&<div className="ai-assessment-preview"><h3>Assessment instructions and rubric</h3><p>{draft.description}</p><h3>Generated questions ({draft.questions.length})</h3><ol>{draft.questions.map((q,i)=><li key={i}><strong>{q.prompt}</strong><p>{q.points} point(s) · {q.question_type.replace("_"," ")}</p>{q.options.length>0&&<ul>{q.options.map((option,j)=><li key={j}>{option}{option===q.correct_answer&&<strong> — Correct answer</strong>}</li>)}</ul>}{q.explanation&&<p><strong>Answer rationale:</strong> {q.explanation}</p>}</li>)}</ol>
  <form action={saveAiAssessmentQuestionsAction}><input type="hidden" name="courseId" value={courseId}/><input type="hidden" name="assessmentId" value={assessmentId}/><input type="hidden" name="draftJson" value={JSON.stringify(draft)}/><button className="button-primary" type="submit">Save and replace question set <span>✓</span></button></form>
  <p className="panel-description">Saving replaces the existing questions in this draft assessment. The assessment remains a draft for your review and approval.</p></div>}
 </section>;
}
