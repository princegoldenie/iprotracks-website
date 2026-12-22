import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logoutAction } from "@/app/actions/auth";

const staffRoles = ["instructor", "instructional_designer", "academic_admin", "admin", "super_admin"];

type Props = { searchParams: Promise<{ view?: string }> };\n\nexport default async function DashboardPage({ searchParams }: Props) {\n  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const name = user.user_metadata?.full_name || user.email || "Learner";
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role === "super_admin" && params.view !== "learner") redirect("/admin");\n  const canAdmin = Boolean(profile && ["academic_admin", "admin", "super_admin"].includes(profile.role));
  const canFinance = Boolean(profile && ["admin", "super_admin"].includes(profile.role));
  const canInstructor = Boolean(profile && staffRoles.includes(profile.role));

  const { data: enrollments, error: enrollmentsError } = await supabase.from("enrollments")
    .select("id,status,progress,updated_at,courses(id,title,description,category,level,duration_hours,status)")
    .eq("user_id", user.id).order("updated_at", { ascending: false });
  const learning = (enrollments || []).filter((entry) => entry.status === "active" || entry.status === "completed");
  const activeCourseIds = learning.map((entry) => {
    const course = entry.courses as unknown as { id: string } | null;
    return course?.id;
  }).filter((id): id is string => Boolean(id));
  const { data: courseModules, error: courseModulesError } = activeCourseIds.length
    ? await supabase.from("course_modules")
        .select("id,course_id,order_number")
        .in("course_id", activeCourseIds)
        .order("order_number", { ascending: true })
    : { data: [] };
  const moduleOrder = new Map((courseModules || []).map((module) => [module.id, module.order_number]));
  const { data: availableLessons, error: availableLessonsError } = activeCourseIds.length
    ? await supabase.from("lessons")
        .select("id,course_id,module_id,title,order_number,status")
        .in("course_id", activeCourseIds)
        .in("status", ["approved", "published"])
        .order("order_number", { ascending: true })
    : { data: [] };
  const orderedAvailableLessons = [...(availableLessons || [])].sort((a, b) =>
    (a.module_id ? moduleOrder.get(a.module_id) ?? 0 : 0) -
    (b.module_id ? moduleOrder.get(b.module_id) ?? 0 : 0) ||
    (a.order_number ?? 0) - (b.order_number ?? 0)
  );
  const availableLessonIds = orderedAvailableLessons.map((lesson) => lesson.id);
  const { data: completedLessonRows, error: completedLessonRowsError } = availableLessonIds.length
    ? await supabase.from("lesson_progress")
        .select("lesson_id,completed")
        .eq("user_id", user.id)
        .in("lesson_id", availableLessonIds)
    : { data: [] };
  const completedLessonIds = new Set(
    (completedLessonRows || []).filter((row) => row.completed).map((row) => row.lesson_id)
  );
  const nextLessonByCourse = new Map<string, { id: string; title: string }>();
  for (const lesson of orderedAvailableLessons) {
    if (!completedLessonIds.has(lesson.id) && !nextLessonByCourse.has(lesson.course_id)) {
      nextLessonByCourse.set(lesson.course_id, { id: lesson.id, title: lesson.title });
    }
  }
  const { data: learnerAssessments, error: learnerAssessmentsError } = activeCourseIds.length
    ? await supabase.from("assessments")
        .select("id,course_id,title,assessment_type,module_id,passing_score,attempts_allowed")
        .in("course_id", activeCourseIds)
        .eq("status", "published")
        .order("created_at", { ascending: true })
    : { data: [] };
  const learnerAssessmentIds = (learnerAssessments || []).map((assessment) => assessment.id);
  const { data: learnerAttempts, error: learnerAttemptsError } = learnerAssessmentIds.length
    ? await supabase.from("assessment_attempts")
        .select("id,assessment_id,status,score,feedback,attempt_number,submitted_at")
        .eq("user_id", user.id)
        .in("assessment_id", learnerAssessmentIds)
        .order("submitted_at", { ascending: false })
    : { data: [] };
  const pendingAssessmentCount = (learnerAssessments || []).filter((assessment) =>
    (learnerAttempts || []).some((attempt) => attempt.assessment_id === assessment.id && attempt.status === "submitted")
  ).length;
  const pending = (enrollments || []).filter((entry) => entry.status === "pending");
  const { data: payments, error: paymentsError } = await supabase.from("payments")
    .select("id,status,amount,currency,created_at,courses(title)")
    .eq("user_id", user.id).eq("status", "pending").order("created_at", { ascending: false });
  const {data:certificates,error:certificatesError}=await supabase.from("course_certificates").select("id,certificate_code,course_title,issued_at,status,revocation_reason").eq("user_id",user.id).order("issued_at",{ascending:false});

  return (
    <main className="workspace learner-workspace">
      <header className="workspace-header">
        <Link className="brand" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>iProTracks workspace</small></span></Link>
        <div className="workspace-header-actions"><Link className="header-cta" href="/dashboard">My learning</Link><Link className="header-cta" href="/profile">My profile</Link><Link className="header-cta" href="/settings">Settings</Link><Link className="header-cta" href="/help">Help centre</Link>{canInstructor&&<Link className="header-cta" href="/instructor">Instructor studio</Link>}{canAdmin&&<Link className="header-cta" href="/admin">Academic admin</Link>}{canFinance&&<Link className="header-cta" href="/admin/payments">Finance</Link>}<form action={logoutAction}><button className="header-cta" type="submit">Sign out</button></form></div><details className="workspace-mobile-menu"><summary aria-label="Open workspace menu"><span></span><span></span><span></span><b>Menu</b></summary><nav><Link href="/courses">Explore course catalog</Link><Link href="/dashboard">My learning</Link><Link href="/profile">My profile</Link><Link href="/settings">Settings & devices</Link><Link href="/help">Help centre & FAQ</Link>{canInstructor&&<Link href="/instructor">Instructor studio</Link>}{canAdmin&&<Link href="/admin">Academic admin</Link>}{canFinance&&<Link href="/admin/payments">Finance</Link>}<form action={logoutAction}><button type="submit">Sign out</button></form></nav></details>
      </header>
      <section className="workspace-content">
        <div className="eyebrow eyebrow-dark">LEARNER WORKSPACE</div>
        <h1>Welcome, {name}.</h1>{[enrollmentsError,courseModulesError,availableLessonsError,completedLessonRowsError,learnerAssessmentsError,learnerAttemptsError,paymentsError,certificatesError].some(Boolean)&&<div className="auth-alert error" role="alert">Some workspace information could not be loaded. Please refresh. Progress and academic results shown here may be incomplete until the data is available.</div>}
        <p className="workspace-intro">Your learning journey, enrolled courses, and progress — all in one place.</p>
        <div className="learner-summary-grid"><article><span>ACTIVE LEARNING</span><strong>{learning.filter((entry)=>entry.status==="active").length}</strong></article><article><span>COMPLETED TRACKS</span><strong>{learning.filter((entry)=>entry.status==="completed").length}</strong></article><article><span>ASSESSMENTS AWAITING GRADING</span><strong>{pendingAssessmentCount}</strong></article><article><span>PAYMENTS PENDING</span><strong>{payments?.length||0}</strong></article></div>
        <section className="learner-section"><div className="learner-section-heading"><div><div className="panel-eyebrow">MY LEARNING</div><h2>Continue your tracks</h2></div><Link href="/courses">Explore catalog</Link></div>
          {learning.length?<div className="learner-course-grid">{learning.map((entry)=>{const course=entry.courses as unknown as {id:string;title:string;description:string|null;category:string|null;level:string|null;status:string}|null;return course?<article className="learner-course-card" key={entry.id}><div className="learner-course-top"><span>{course.category||"IPPN PRACTICAL TRACK"}</span><span className={"status-pill status-"+entry.status}>{entry.status}</span></div><h3>{course.title}</h3><p>{course.description||"A practical learning pathway from IPPN Global Academy."}</p><div className="progress-label"><span>LESSON PROGRESS</span><strong>{entry.progress}%</strong></div><div className="progress-track"><span style={{width:Math.max(0,Math.min(100,entry.progress))+"%"}}/></div><small className="learner-progress-note">This tracks lessons completed. Full academic completion also requires passing published assessments and completing the final project.</small>{nextLessonByCourse.get(course.id) && <p className="learner-next-lesson"><span>NEXT LESSON</span><strong>{nextLessonByCourse.get(course.id)?.title}</strong></p>}<Link className="button-primary learner-course-cta" href={nextLessonByCourse.get(course.id) ? "/learning/"+course.id+"/"+nextLessonByCourse.get(course.id)?.id : "/learning/"+course.id}>{nextLessonByCourse.get(course.id) ? "Continue learning" : entry.status==="completed" ? "Review course" : "Open course"}</Link></article>:null})}</div>:<div className="catalog-empty learner-empty"><div className="empty-mark">IP</div><h2>Your learning space is ready.</h2><p>Enroll in a published course to start tracking lessons and practical progress here.</p><Link className="button-primary" href="/courses">Explore published courses <span></span></Link></div>}
        </section>
        {(learnerAssessments || []).length > 0 && <section className="learner-section"><div className="learner-section-heading"><div><div className="panel-eyebrow">ASSESSMENTS & FEEDBACK</div><h2>Your academic results</h2></div></div><div className="learner-assessment-dashboard-list">{(learnerAssessments || []).map((assessment) => {const course=learning.find((entry)=>{const item=entry.courses as unknown as {id:string}|null;return item?.id===assessment.course_id;})?.courses as unknown as {id:string;title:string}|null;const history=(learnerAttempts||[]).filter((attempt)=>attempt.assessment_id===assessment.id);const latest=history[0];const awaiting=history.some((attempt)=>attempt.status==="submitted");const remaining=Math.max(0,assessment.attempts_allowed-history.length);return <article className="learner-assessment-dashboard-card" key={assessment.id}><div className="learner-assessment-dashboard-main"><span className="learner-assessment-type">{assessment.assessment_type.replace("_"," ").toUpperCase()}{assessment.module_id?" · MODULE ASSESSMENT":" · COURSE ASSESSMENT"}</span><h3>{assessment.title}</h3><p>{course?.title||"Enrolled course"}</p><small>{history.length} of {assessment.attempts_allowed} attempt(s) used · Pass mark {assessment.passing_score}%</small>{latest?.feedback&&<div className="learner-feedback-note"><strong>Instructor feedback</strong><p>{latest.feedback}</p></div>}</div><div className="learner-assessment-dashboard-status">{awaiting?<span className="status-pill status-submitted">Awaiting grading</span>:latest?<span className={"status-pill status-"+latest.status}>{latest.score===null?latest.status:Number(latest.score).toFixed(1)+"% · "+latest.status}</span>:<span className="status-pill">Not attempted</span>}<Link href={"/learning/"+assessment.course_id} className="learning-lesson-open">View in course</Link></div></article>})}</div></section>}
        {payments && payments.length > 0 && <section className="learner-section"><div className="learner-section-heading"><div><div className="panel-eyebrow">ENROLLMENT PAYMENTS</div><h2>Awaiting verification</h2></div></div><div className="pending-payment-list">{payments.map((payment)=>{const course=payment.courses as unknown as {title:string}|null;return <article key={payment.id}><div><strong>{course?.title||"Course payment"}</strong><small>Bank transfer reference submitted. Academic enrollment unlocks after payment verification.</small></div><span className="status-pill status-submitted">{payment.currency} {Number(payment.amount).toLocaleString("en-NG")} · PENDING</span></article>})}</div></section>}
        {certificates && certificates.length > 0 && <section className="learner-section"><div className="learner-section-heading"><div><div className="panel-eyebrow">ACHIEVEMENTS</div><h2>My certificates</h2></div></div><div className="learner-certificate-grid">{certificates.map((certificate)=><article className="learner-certificate-card" key={certificate.id}><div className="learner-certificate-mark">IP</div><div className="learner-certificate-info"><strong>{certificate.course_title}</strong><small>{certificate.certificate_code} · {new Date(certificate.issued_at).toLocaleDateString("en-NG")}</small></div><span className={"status-pill status-"+certificate.status}>{certificate.status}</span>{certificate.status==="issued"?<Link className="button-primary learner-course-cta" href={"/certificates/"+certificate.id}>View certificate</Link>:<p className="certificate-revocation-note">{certificate.revocation_reason||"This certificate has been revoked."}</p>}</article>)}</div></section>}
        {pending.length>0&&<section className="learner-section"><div className="panel-eyebrow">ENROLLMENT STATUS</div><h2>Awaiting enrollment</h2><p className="workspace-intro">Some course requests are still being processed.</p></section>}
      </section>
    </main>
  );
}
