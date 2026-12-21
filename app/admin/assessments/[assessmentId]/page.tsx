import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { approveAssessmentAction, publishAssessmentAction, returnAssessmentForRevisionAction, unpublishAssessmentAction } from "@/app/actions/admin-assessment";
import { logoutAction } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";

type Props = { params: Promise<{ assessmentId: string }>; searchParams: Promise<{ error?: string; notice?: string }> };
const staffRoles = ["academic_admin", "admin", "super_admin"];
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9]{3}-[89ab][0-9]{3}-[0-9a-f]{12}$/i;

export default async function AssessmentReviewPage({ params, searchParams }: Props) {
  const { assessmentId } = await params;
  const messages = await searchParams;
  if (!uuidPattern.test(assessmentId)) notFound();

  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || !staffRoles.includes(profile.role)) redirect("/dashboard");

  const { data: assessment } = await supabase.from("assessments")
    .select("id,title,description,assessment_type,status,passing_score,attempts_allowed,course_id,review_notes,reviewed_by,reviewed_at,published_by,published_at")
    .eq("id", assessmentId).maybeSingle();
  if (!assessment) notFound();
  const { data: course } = await supabase.from("courses").select("id,title,status").eq("id", assessment.course_id).maybeSingle();
  if (!course) notFound();

  const { data: questions } = await supabase.from("assessment_questions")
    .select("id,prompt,question_type,options,points,order_number")
    .eq("assessment_id", assessmentId).order("order_number", { ascending: true });
  const questionIds = (questions || []).map((question) => question.id);
  const { data: keys } = questionIds.length
    ? await supabase.from("assessment_answer_keys").select("question_id,correct_answer,explanation").in("question_id", questionIds)
    : { data: [] };
  const keyMap = new Map((keys || []).map((key) => [key.question_id, key]));
  const hasMissingKeys = (questions || []).some((question) => {
    if (question.question_type !== "multiple_choice") return false;
    const options = Array.isArray(question.options) ? question.options.filter((option): option is string => typeof option === "string") : [];
    const answer = keyMap.get(question.id)?.correct_answer;
    return !answer || !options.includes(answer);
  });
  const canPublish = course.status === "published" && Boolean(questions?.length) && !hasMissingKeys;

  return (
    <main className="workspace admin-workspace">
      <header className="workspace-header"><Link className="brand" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>Assessment QA</small></span></Link><div className="workspace-header-actions"><Link className="header-cta" href="/admin/assessments">Assessment queue</Link><Link className="header-cta" href={"/admin/courses/"+course.id}>Course review</Link><form action={logoutAction}><button className="header-cta" type="submit">Sign out ↗</button></form></div></header>
      <section className="instructor-content">
        <Link className="back-link" href="/admin/assessments">← Back to assessment queue</Link>
        <div className="instructor-hero admin-review-hero"><div><div className="eyebrow eyebrow-dark">{assessment.assessment_type.toUpperCase()} · ACADEMIC REVIEW</div><h1>{assessment.title}</h1><p>{assessment.description||"No assessment description provided."}</p><div className="course-detail-meta"><span>Course: {course.title}</span><span>Pass mark: {assessment.passing_score}%</span><span>Attempts: {assessment.attempts_allowed}</span></div></div><span className={"status-pill status-"+assessment.status}>{assessment.status}</span></div>
        {messages.error&&<div className="auth-alert error" role="alert">{messages.error}</div>}{messages.notice&&<div className="auth-alert" role="status">{messages.notice}</div>}
        {assessment.review_notes&&<div className="review-note-panel"><strong>Latest review note</strong><p>{assessment.review_notes}</p></div>}
        <section className="authoring-panel admin-review-panel"><div className="panel-eyebrow">ASSESSMENT GOVERNANCE</div><h2>Review and publication</h2><p className="panel-description">Question and answer-key data are visible only to authorized academic staff and the course’s instructor. Learners receive question content without answer keys.</p>
          {assessment.status==="submitted"&&<div className="review-action-row">{profile.role==="super_admin"?<form action={approveAssessmentAction}><input type="hidden" name="assessmentId" value={assessmentId}/><button className="button-primary" type="submit">Approve assessment <span>✓</span></button></form>:<span className="review-blocked">Awaiting final approval by IPPN Super Admin.</span>}<form className="review-return-form" action={returnAssessmentForRevisionAction}><input type="hidden" name="assessmentId" value={assessmentId}/><label>Return for revision<textarea name="reviewNotes" rows={3} minLength={5} maxLength={2000} placeholder="Give clear feedback on assessment alignment, clarity, or scoring." required/></label><button className="button-quiet review-return-button" type="submit">Return to draft ↗</button></form></div>}
          {assessment.status==="approved"&&<div className="review-action-row"><div>{canPublish&&profile.role==="super_admin"?<form action={publishAssessmentAction}><input type="hidden" name="assessmentId" value={assessmentId}/><button className="button-primary" type="submit">Publish assessment <span>↗</span></button></form>:<span className="review-blocked">{course.status!=="published"?"Publish the course first.":!questions?.length?"Add at least one question.":"Add valid answer keys for every multiple-choice question."}</span>}</div><form className="review-return-form" action={returnAssessmentForRevisionAction}><input type="hidden" name="assessmentId" value={assessmentId}/><label>Return for revision<textarea name="reviewNotes" rows={3} minLength={5} maxLength={2000} placeholder="Give clear revision feedback." required/></label><button className="button-quiet review-return-button" type="submit">Return to draft ↗</button></form></div>}
          {assessment.status==="published"&&<div className="review-action-row">{profile.role==="super_admin"?<form action={unpublishAssessmentAction}><input type="hidden" name="assessmentId" value={assessmentId}/><button className="button-quiet review-return-button" type="submit">Unpublish assessment ↗</button></form>:<span className="review-blocked">Only IPPN Super Admin can unpublish this assessment.</span>}<form className="review-return-form" action={returnAssessmentForRevisionAction}><input type="hidden" name="assessmentId" value={assessmentId}/><label>Return for revision<textarea name="reviewNotes" rows={3} minLength={5} maxLength={2000} placeholder="Explain what needs to change." required/></label><button className="button-quiet review-return-button" type="submit">Return to draft ↗</button></form></div>}
          {assessment.status==="draft"&&<p className="detail-muted">This assessment is a draft. The instructor or academic staff can edit it and submit it for review.</p>}
        </section>
        <section className="authoring-panel admin-lessons-panel"><div className="panel-eyebrow">QUESTION-LEVEL QUALITY REVIEW</div><h2>Questions <span className="lesson-count">{questions?.length||0}</span></h2>
          {questions?.length?<div className="assessment-question-list">{questions.map((question)=>{const options=Array.isArray(question.options)?question.options.filter((option):option is string=>typeof option==="string"):[];const key=keyMap.get(question.id);return <article className="assessment-question-card" key={question.id}><div className="assessment-question-header"><span className="lesson-order">{String(question.order_number||1).padStart(2,"0")}</span><div><h3>{question.prompt}</h3><small>{question.question_type.replace("_"," ").toUpperCase()} · {question.points} point(s)</small></div></div>{options.length>0&&<ol className="assessment-options-list">{options.map((option,index)=><li key={index}>{option}{key?.correct_answer===option&&<span className="correct-option-mark">✓ Correct answer</span>}</li>)}</ol>}{key?.explanation&&<div className="review-note-panel review-note-small"><strong>Answer explanation</strong><p>{key.explanation}</p></div>}</article>})}</div>:<div className="catalog-empty catalog-empty-small"><p>No questions are included in this assessment.</p></div>}
        </section>
      </section>
    </main>
  );
}
