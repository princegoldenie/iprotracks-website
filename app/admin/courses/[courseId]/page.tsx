import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { approveCourseAction, approveLessonAction, publishCourseAction, returnCourseForRevisionAction, returnLessonForRevisionAction, unpublishCourseAction } from "@/app/actions/admin";
import { logoutAction } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";

type Props = { params: Promise<{ courseId: string }>; searchParams: Promise<{ error?: string; notice?: string }> };
const staffRoles = ["academic_admin", "admin", "super_admin"];
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default async function CourseReviewPage({ params, searchParams }: Props) {
  const { courseId } = await params;
  const messages = await searchParams;
  if (!uuidPattern.test(courseId)) notFound();

  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || !staffRoles.includes(profile.role)) redirect("/dashboard");

  const { data: course } = await supabase.from("courses")
    .select("id,title,description,status,category,level,duration_hours,price,currency,learning_objectives,instructor_id,review_notes,reviewed_by,reviewed_at,published_by,published_at")
    .eq("id", courseId).maybeSingle();
  if (!course) notFound();

  const { data: lessons } = await supabase.from("lessons")
    .select("id,title,description,content,order_number,status,lesson_type,video_url,review_notes,reviewed_at")
    .eq("course_id", courseId).order("order_number", { ascending: true });

  const objectives = Array.isArray(course.learning_objectives)
    ? course.learning_objectives.filter((item): item is string => typeof item === "string")
    : [];
  const allLessonsApproved = Boolean(lessons?.length && lessons.every((lesson) => ["approved", "published"].includes(lesson.status)));

  return (
    <main className="workspace admin-workspace">
      <header className="workspace-header">
        <Link className="brand" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>Academic review</small></span></Link>
        <div className="workspace-header-actions"><Link className="header-cta" href="/admin">Review queue</Link><form action={logoutAction}><button className="header-cta" type="submit">Sign out ↗</button></form></div>
      </header>
      <section className="instructor-content">
        <Link className="back-link" href="/admin">← Back to academic admin studio</Link>
        <div className="instructor-hero admin-review-hero"><div><div className="eyebrow eyebrow-dark">COURSE AND LESSON REVIEW</div><h1>{course.title}</h1><p>{course.description||"No course description provided."}</p><div className="course-detail-meta">{course.category&&<span>{course.category}</span>}{course.level&&<span>{course.level}</span>}{course.duration_hours&&<span>{course.duration_hours} hours</span>}<span>{course.price===0?"Free":`${course.currency||"NGN"} ${Number(course.price).toLocaleString("en-NG")}`}</span></div></div><span className={"status-pill status-"+course.status}>{course.status.replace("_"," ")}</span></div>
        {objectives.length > 0 && <section className="authoring-panel objective-review-panel"><div className="panel-eyebrow">LEARNING OBJECTIVES</div><h2>Course outcomes</h2><ul className="objective-list">{objectives.map((item, index) => <li key={index}><span>✓</span>{item}</li>)}</ul></section>}
        {messages.error&&<div className="auth-alert error" role="alert">{messages.error}</div>}
        {messages.notice&&<div className="auth-alert" role="status">{messages.notice}</div>}
        {course.review_notes&&<div className="review-note-panel"><strong>Latest review note</strong><p>{course.review_notes}</p></div>}
        {course.status==="published"&&<p className="admin-live-link"><Link href={"/courses/"+course.id} target="_blank" rel="noreferrer">Open public course page ↗</Link></p>}
        <section className="authoring-panel admin-review-panel"><div className="panel-eyebrow">ACADEMIC REVIEW</div><h2>Course approval</h2><p className="panel-description">Approve the course brief first. Publishing is enabled only when at least one lesson exists and all lessons are approved.</p>
          {course.status==="submitted"&&<div className="review-action-row"><form action={approveCourseAction}><input type="hidden" name="courseId" value={courseId}/><button className="button-primary" type="submit">Approve course <span>✓</span></button></form><form className="review-return-form" action={returnCourseForRevisionAction}><input type="hidden" name="courseId" value={courseId}/><label>Return for revision<textarea name="reviewNotes" rows={2} minLength={5} maxLength={2000} placeholder="Give the instructor clear, actionable revision feedback." required/></label><button className="button-quiet review-return-button" type="submit">Return course to draft ↗</button></form></div>}
          {course.status==="approved"&&<div className="review-action-row"><div><span className={allLessonsApproved?"review-ready":"review-blocked"}>{allLessonsApproved?"All lessons approved — ready to publish":"Lesson approval is still required before publishing"}</span>{allLessonsApproved&&<form action={publishCourseAction}><input type="hidden" name="courseId" value={courseId}/><button className="button-primary" type="submit">Publish course <span>↗</span></button></form>}</div><form className="review-return-form" action={returnCourseForRevisionAction}><input type="hidden" name="courseId" value={courseId}/><label>Return for revision<textarea name="reviewNotes" rows={2} minLength={5} maxLength={2000} placeholder="Give the instructor clear, actionable revision feedback." required/></label><button className="button-quiet review-return-button" type="submit">Return course to draft ↗</button></form></div>}
          {course.status==="published"&&<div className="review-action-row"><form action={unpublishCourseAction}><input type="hidden" name="courseId" value={courseId}/><button className="button-quiet review-return-button" type="submit">Unpublish course ↗</button></form><form className="review-return-form" action={returnCourseForRevisionAction}><input type="hidden" name="courseId" value={courseId}/><label>Withdraw and return for revision<textarea name="reviewNotes" rows={2} minLength={5} maxLength={2000} placeholder="Explain the changes required before republishing." required/></label><button className="button-quiet review-return-button" type="submit">Withdraw to draft ↗</button></form></div>}
          {course.status==="draft"&&<p className="detail-muted">This course is currently a draft. The instructor can update it and submit it again when ready.</p>}
        </section>
        <section className="authoring-panel admin-lessons-panel"><div className="panel-eyebrow">LESSON-BY-LESSON REVIEW</div><h2>Course lessons <span className="lesson-count">{lessons?.length||0}</span></h2><p className="panel-description">Read each lesson and approve it individually. Draft lessons remain private until the course is published.</p>
          {lessons?.length? <div className="admin-lesson-review-list">{lessons.map((lesson)=><article className="admin-lesson-review" key={lesson.id}><div className="admin-lesson-heading"><span className="lesson-order">{String(lesson.order_number||1).padStart(2,"0")}</span><div><h3>{lesson.title}</h3>{lesson.description&&<p>{lesson.description}</p>}</div><span className={"status-pill status-"+lesson.status}>{lesson.status}</span></div>{lesson.content&&<pre className="review-content">{lesson.content}</pre>}{lesson.lesson_type==="video"&&lesson.video_url&&<p className="review-video-link"><Link href={lesson.video_url} target="_blank" rel="noreferrer">Open lesson video ↗</Link></p>}{lesson.review_notes&&<div className="review-note-panel review-note-small"><strong>Lesson revision note</strong><p>{lesson.review_notes}</p></div>}<div className="lesson-review-controls">{["draft","submitted"].includes(lesson.status)&&<form action={approveLessonAction}><input type="hidden" name="courseId" value={courseId}/><input type="hidden" name="lessonId" value={lesson.id}/><button className="button-primary" type="submit">Approve lesson <span>✓</span></button></form>}{["approved","published"].includes(lesson.status)&&course.status!=="published"&&<form className="review-return-form" action={returnLessonForRevisionAction}><input type="hidden" name="courseId" value={courseId}/><input type="hidden" name="lessonId" value={lesson.id}/><label>Return lesson<textarea name="reviewNotes" rows={2} minLength={5} maxLength={2000} placeholder="Specific feedback for this lesson." required/></label><button className="button-quiet review-return-button" type="submit">Return lesson to draft ↗</button></form>}</div></article>)}</div>:<div className="catalog-empty catalog-empty-small"><p>No lessons have been authored for this course yet.</p></div>}
        </section>
      </section>
    </main>
  );
}
