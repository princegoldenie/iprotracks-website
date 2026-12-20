import Link from "next/link";
import { redirect } from "next/navigation";
import { createLessonAction, submitCourseAction, updateCourseAction, updateLessonAction } from "@/app/actions/courses";
import { logoutAction } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";

type Props = { params: Promise<{ courseId: string }>; searchParams: Promise<{ error?: string; notice?: string }> };
const staffRoles = ["academic_admin", "admin", "super_admin"];
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default async function InstructorCoursePage({ params, searchParams }: Props) {
  const { courseId } = await params;
  const messages = await searchParams;
  if (!uuidPattern.test(courseId)) redirect("/instructor");

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || !["instructor", ...staffRoles].includes(profile.role)) redirect("/dashboard");

  const { data: course } = await supabase.from("courses")
    .select("id,title,description,status,category,level,duration_hours,price,currency,instructor_id,review_notes,learning_objectives")
    .eq("id", courseId).maybeSingle();
  if (!course) redirect("/instructor");
  const isStaff = staffRoles.includes(profile.role);
  if (!isStaff && course.instructor_id !== user.id) redirect("/instructor");

  const { data: lessons } = await supabase.from("lessons")
    .select("id,title,description,content,order_number,status,lesson_type,video_url,review_notes")
    .eq("course_id", courseId).order("order_number", { ascending: true });
  const nextOrder = Math.max(0, ...(lessons || []).map((lesson) => lesson.order_number || 0)) + 1;
  const canEditLessons = isStaff || course.status === "draft";
  const canAddLessons = canEditLessons;
  const canEditCourse = isStaff || course.status === "draft";
  const learningObjectives = Array.isArray(course.learning_objectives) ? course.learning_objectives.filter((item): item is string => typeof item === "string") : [];

  return (
    <main className="workspace instructor-workspace">
      <header className="workspace-header">
        <Link className="brand" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>Instructor studio</small></span></Link>
        <div className="workspace-header-actions"><Link className="header-cta" href={"/instructor/courses/"+courseId+"/assessments"}>Assessments ↗</Link><Link className="header-cta" href="/instructor">All courses</Link><form action={logoutAction}><button className="header-cta" type="submit">Sign out ↗</button></form></div>
      </header>
      <section className="instructor-content">
        <Link className="back-link" href="/instructor">← Back to instructor studio</Link>
        <div className="instructor-hero course-author-hero"><div><div className="eyebrow eyebrow-dark">COURSE AUTHORING · LESSON MANAGEMENT</div><h1>{course.title}</h1><p>{course.description || "Course description has not been added yet."}</p></div><span className={"status-pill status-" + course.status}>{course.status.replace("_", " ")}</span></div>
        {messages.error && <div className="auth-alert error" role="alert">{messages.error}</div>}
        {messages.notice && <div className="auth-alert" role="status">{messages.notice}</div>}
        {course.review_notes && <div className="review-note-panel"><strong>Academic feedback</strong><p>{course.review_notes}</p></div>}
        {canEditCourse && <section className="authoring-panel course-details-editor"><div className="panel-eyebrow">COURSE INFORMATION</div><h2>Edit course details</h2><p className="panel-description">Course metadata and learning outcomes appear on the public course page after approval and publication.</p><form className="authoring-form" action={updateCourseAction}><input type="hidden" name="courseId" value={courseId}/><label>Course title<input name="title" defaultValue={course.title} minLength={3} maxLength={120} required/></label><label>Description<textarea name="description" rows={4} maxLength={2000} defaultValue={course.description||""}/></label><div className="form-two-columns"><label>Category<input name="category" defaultValue={course.category||""} maxLength={120} placeholder="e.g. Digital Skills"/></label><label>Level<input name="level" defaultValue={course.level||""} maxLength={80} placeholder="Beginner / Intermediate / Advanced"/></label></div><div className="form-two-columns"><label>Duration (hours)<input name="durationHours" type="number" min={1} max={2000} defaultValue={course.duration_hours||""}/></label><label>Course price (NGN)<input name="price" type="number" min={0} max={100000000} step="0.01" defaultValue={course.price} required/></label></div><label>Learning outcomes (one outcome per line)<textarea name="learningObjectives" rows={6} maxLength={6000} defaultValue={learningObjectives.join("\\n")} placeholder={"Describe what learners should be able to do after completing this course.\\nOne measurable outcome per line."}/></label><button className="button-primary" type="submit">Save course information <span>↗</span></button></form></section>}
        <section className="authoring-panel lesson-list-panel"><div className="panel-eyebrow">COURSE STRUCTURE</div><h2>Lessons <span className="lesson-count">{lessons?.length || 0}</span></h2><p className="panel-description">Lesson content stays private until academic staff approves the course and its lessons.</p>
          {lessons?.length ? <ol className="authoring-lesson-list">{lessons.map((lesson) => <li className="instructor-lesson-entry" key={lesson.id}><div className="instructor-lesson-summary"><span className="lesson-order">{String(lesson.order_number || 1).padStart(2, "0")}</span><div className="lesson-item-main"><strong>{lesson.title}</strong>{lesson.description && <small>{lesson.description}</small>}{lesson.review_notes && <small className="lesson-feedback">Academic feedback: {lesson.review_notes}</small>}</div><span className={"status-pill status-" + lesson.status}>{lesson.status}</span></div>{canEditLessons && <details className="lesson-edit-details"><summary>Edit lesson content</summary><form className="authoring-form lesson-edit-form" action={updateLessonAction}><input type="hidden" name="courseId" value={courseId}/><input type="hidden" name="lessonId" value={lesson.id}/><div className="form-two-columns"><label>Lesson title<input name="title" defaultValue={lesson.title} minLength={2} maxLength={160} required/></label><label>Order number<input name="orderNumber" type="number" min={1} max={1000} defaultValue={lesson.order_number || 1} required/></label></div><label>Short description<textarea name="description" rows={2} maxLength={1000} defaultValue={lesson.description || ""}/></label><label>Lesson type<select name="lessonType" defaultValue={lesson.lesson_type}><option value="text">Text / reading lesson</option><option value="video">Video lesson</option></select></label><label>Lesson content<textarea name="content" rows={6} maxLength={50000} defaultValue={lesson.content || ""}/></label><label>Video URL<input name="videoUrl" type="url" defaultValue={lesson.video_url || ""} placeholder="https://..."/></label><button className="button-primary" type="submit">Save revision <span>↗</span></button></form></details>}</li>)}</ol> : <div className="catalog-empty catalog-empty-small"><p>No lessons yet. Add the first lesson to shape this course.</p></div>}
        </section>
        {canAddLessons && <section className="authoring-panel add-lesson-panel"><div className="panel-eyebrow">ADD LEARNING CONTENT</div><h2>Create a lesson draft</h2><form className="authoring-form" action={createLessonAction}><input type="hidden" name="courseId" value={courseId}/><div className="form-two-columns"><label>Lesson title<input name="title" minLength={2} maxLength={160} placeholder="e.g. Introduction and learning goals" required/></label><label>Order number<input name="orderNumber" type="number" min={1} max={1000} defaultValue={nextOrder} required/></label></div><label>Short description<textarea name="description" rows={2} maxLength={1000} placeholder="What will this lesson cover?"/></label><label>Lesson type<select name="lessonType" defaultValue="text"><option value="text">Text / reading lesson</option><option value="video">Video lesson</option></select></label><label>Lesson content<textarea name="content" rows={7} maxLength={50000} placeholder="Write lesson text here. HTML is not interpreted; content will be rendered safely as text."/></label><label>Video URL (required for video type)<input name="videoUrl" type="url" placeholder="https://..."/></label><button className="button-primary" type="submit">Save lesson draft <span>↗</span></button></form></section>}
        {course.status === "draft" && <section className="submit-review-panel"><div><strong>Ready for academic review?</strong><p>When your course structure is prepared, submit it for approval. Publishing is performed by authorized academic staff.</p></div><form action={submitCourseAction}><input type="hidden" name="courseId" value={courseId}/><button className="button-primary" type="submit">Submit for review <span>↗</span></button></form></section>}
        {course.status === "submitted" && <div className="auth-alert">This course is submitted and frozen for academic review. If revisions are required, academic staff will return it to draft.</div>}
        {course.status === "approved" && <div className="auth-alert">This course is approved and awaiting publication. Authoring is closed until academic staff return it for revision.</div>}
        {course.status === "published" && <div className="auth-alert">This course is published. New lesson drafts remain hidden until academic staff review them.</div>}
      </section>
    </main>
  );
}
