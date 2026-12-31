import Link from "next/link";
import { notFound } from "next/navigation";
import { enrollFreeCourseAction, submitCoursePaymentAction } from "@/app/actions/enrollment";
import { createClient } from "@/lib/supabase/server";

type Props = { params: Promise<{ courseId: string }>; searchParams: Promise<{ error?: string; notice?: string }> };

export default async function CourseDetailPage({ params, searchParams }: Props) {
  const { courseId } = await params;
  const messages = await searchParams;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(courseId)) notFound();

  const supabase = await createClient();
  const { data: course, error } = await supabase.from("courses")
    .select("id,title,description,category,level,duration_hours,duration_value,duration_unit,course_code,price,currency,learning_objectives")
    .eq("id", courseId).eq("status", "published").maybeSingle();
  if (error || !course) notFound();

  const {data:modules}=await supabase.from("course_modules").select("id,title,description,order_number").eq("course_id",courseId).order("order_number",{ascending:true});
  const { data: lessons } = await supabase.from("lessons")
    .select("id,module_id,title,description,order_number,status")
    .eq("course_id", courseId).in("status", ["approved", "published"])
    .order("order_number", { ascending: true });

  const { data: { user } } = await supabase.auth.getUser();
  let enrollment: { id: string; status: string; progress: number } | null = null;
  let payment: { id: string; status: string; reference: string | null; admin_note: string | null } | null = null;
  if (user) {
    const { data } = await supabase.from("enrollments").select("id,status,progress")
      .eq("user_id", user.id).eq("course_id", courseId).maybeSingle();
    enrollment = data;
    const { data: paymentData } = await supabase.from("payments").select("id,status,reference,admin_note")
      .eq("user_id", user.id).eq("course_id", courseId)
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    payment = paymentData;
  }

  const groupedModules=(modules||[]).map((module)=>({...module,lessons:(lessons||[]).filter((lesson)=>lesson.module_id===module.id)})).filter((module)=>module.lessons.length>0);
  const standaloneLessons=(lessons||[]).filter((lesson)=>!lesson.module_id);

  const objectives = Array.isArray(course.learning_objectives)
    ? course.learning_objectives.filter((item): item is string => typeof item === "string")
    : [];

  return (
    <main className="course-detail-page">
      <header className="catalog-header"><Link className="brand" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>iProTracks</small></span></Link><nav><Link href="/courses">All courses</Link><Link href="/login">Sign in</Link></nav></header>
      <section className="course-detail-hero">
        <Link className="back-link" href="/courses">← Back to catalog</Link>
        <div className="eyebrow">{course.category || "IPPN PRACTICAL TRACK"}</div>
        <h1>{course.title}</h1>
        <p>{course.description || "A practical learning pathway from IPPN Global Academy."}</p>
        <div className="course-detail-meta">{course.course_code && <span>Course code: {course.course_code}</span>}{course.level && <span>{course.level}</span>}{course.duration_value ? <span>{course.duration_value} {course.duration_unit||"hours"}</span> : course.duration_hours ? <span>{course.duration_hours} learning hours</span> : null}<span>{course.price === 0 ? "Free" : `${course.currency || "NGN"} ${Number(course.price).toLocaleString("en-NG")}`}</span></div>
        {messages.error && <div className="auth-alert error" role="alert">{messages.error}</div>}
        {messages.notice && <div className="auth-alert" role="status">{messages.notice}</div>}
        {payment?.status === "rejected" && payment.admin_note && <div className="review-note-panel"><strong>Payment feedback</strong><p>{payment.admin_note}</p></div>}
      </section>
      <section className="course-detail-body">
        <div className="course-detail-main">
          <div className="eyebrow eyebrow-dark">LEARNING OUTCOMES</div><h2>What you will work toward</h2>
          {objectives.length ? <ul className="objective-list">{objectives.map((item, i) => <li key={i}><span>✓</span>{item}</li>)}</ul> : <p className="detail-muted">Course outcomes and practical projects are being prepared by the academic team.</p>}
          <div className="eyebrow eyebrow-dark lesson-eyebrow">COURSE OUTLINE</div><h2>Published lessons</h2>
          {lessons?.length ? <div className="public-module-outline">{groupedModules.map((module)=><section className="public-module-section" key={module.id}><div className="public-module-heading"><span>MODULE {String(module.order_number).padStart(2,"0")}</span><strong>{module.title}</strong><small>{module.lessons.length} lesson(s)</small></div><ol className="outline-list">{module.lessons.map((lesson)=><li key={lesson.id}><span className="outline-number">{String(lesson.order_number||1).padStart(2,"0")}</span><div><strong>{lesson.title}</strong>{lesson.description&&<p>{lesson.description}</p>}</div><span className="outline-state">LESSON</span></li>)}</ol></section>)}{standaloneLessons.length>0&&<section className="public-module-section"><div className="public-module-heading"><span>ADDITIONAL</span><strong>Standalone lessons</strong></div><ol className="outline-list">{standaloneLessons.map((lesson)=><li key={lesson.id}><span className="outline-number">{String(lesson.order_number||1).padStart(2,"0")}</span><div><strong>{lesson.title}</strong>{lesson.description&&<p>{lesson.description}</p>}</div><span className="outline-state">LESSON</span></li>)}</ol></section>}</div> : <div className="catalog-empty catalog-empty-small"><p>The lesson outline will be shown when the instructor publishes course lessons.</p></div>}
        </div>
        <aside className="course-detail-aside"><div className="aside-card"><div className="eyebrow">READY TO BEGIN?</div><h3>Take the next step.</h3>
          {enrollment && ["active", "completed"].includes(enrollment.status) ? <><p>You are enrolled in this course. Your recorded progress is {enrollment.progress}%.</p><Link className="button-primary" href={"/learning/" + course.id}>Continue learning <span>↗</span></Link></>
          : payment?.status === "pending" ? <><p>Your transfer reference has been received. Enrollment will unlock after the finance team verifies the payment.</p><span className="workspace-status">PAYMENT PENDING</span></>
          : payment?.status === "approved" ? <><p>Your payment is verified. Open your learning workspace.</p><Link className="button-primary" href={"/learning/" + course.id}>Open course <span>↗</span></Link></>
          : !user ? <><p>Create your learner account to register for this track.</p><Link className="button-primary" href={"/signup?course=" + course.id}>Create account <span>↗</span></Link></>
          : course.price === 0 ? <><p>This course is free. Enroll to unlock the approved lessons and track your progress.</p><form action={enrollFreeCourseAction}><input type="hidden" name="courseId" value={course.id}/><button className="button-primary" type="submit">Enroll for free <span>↗</span></button></form></>
          : <><p>After completing a bank transfer using IPPN’s official payment instructions, submit the transfer reference below for manual verification.</p><form className="authoring-form payment-reference-form" action={submitCoursePaymentAction}><input type="hidden" name="courseId" value={course.id}/><label>Transfer reference<input name="reference" minLength={4} maxLength={150} placeholder="Enter the bank transfer reference" required/></label><button className="button-primary" type="submit">Submit payment reference <span>↗</span></button></form><small>Do not submit a reference until the transfer has been completed. Verification is handled by authorized finance admins.</small></>}
          <small>Course content unlocks after enrollment approval.</small>
        </div></aside>
      </section>
      <footer className="site-footer"><Link className="brand brand-footer" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>iProTracks</small></span></Link><span>© 2026 IPPN Global Academy Ltd.</span><span className="footer-motto">Blazing The Trail.</span></footer>
    </main>
  );
}
