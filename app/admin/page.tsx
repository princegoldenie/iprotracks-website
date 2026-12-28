import Link from "next/link";
import { redirect } from "next/navigation";
import { logoutAction } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";
import WorkspaceMobileMenu from "@/app/workspace-mobile-menu";

type Props = { searchParams: Promise<{ error?: string }> };
const staffRoles = ["academic_admin", "admin", "super_admin"];

export default async function AcademicAdminPage({ searchParams }: Props) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role,access_active").eq("id", user.id).maybeSingle();
  if (!profile || profile.access_active === false || !staffRoles.includes(profile.role)) redirect("/dashboard");

  const { data: courses } = await supabase.from("courses")
    .select("id,title,status,category,updated_at")
    .order("updated_at", { ascending: false });
  const courseRows = courses || [];
  const courseIds = courseRows.map((course) => course.id);

  const [moduleResult, lessonResult, assessmentResult, enrollmentResult] = await Promise.all([
    courseIds.length ? supabase.from("course_modules").select("id,course_id").in("course_id", courseIds) : Promise.resolve({ data: [] }),
    courseIds.length ? supabase.from("lessons").select("id,course_id,status").in("course_id", courseIds) : Promise.resolve({ data: [] }),
    courseIds.length ? supabase.from("assessments").select("id,course_id,title,assessment_type,status").in("course_id", courseIds) : Promise.resolve({ data: [] }),
    courseIds.length ? supabase.from("enrollments").select("id,course_id,status,progress").in("course_id", courseIds) : Promise.resolve({ data: [] }),
  ]);

  const modules = moduleResult.data || [];
  const lessons = lessonResult.data || [];
  const assessments = assessmentResult.data || [];
  const enrollments = enrollmentResult.data || [];
  const assessmentIds = assessments.map((item) => item.id);
  const lessonIds = lessons.map((item) => item.id);

  const [attemptResult, progressResult] = await Promise.all([
    assessmentIds.length ? supabase.from("assessment_attempts").select("assessment_id,status,score").in("assessment_id", assessmentIds) : Promise.resolve({ data: [] }),
    lessonIds.length ? supabase.from("lesson_progress").select("lesson_id,completed").in("lesson_id", lessonIds) : Promise.resolve({ data: [] }),
  ]);
  const attempts = attemptResult.data || [];
  const lessonProgress = progressResult.data || [];

  const countStatus = (rows: Array<{ status: string | null }>, status: string) => rows.filter((row) => row.status === status).length;
  const submittedCourses = countStatus(courseRows, "submitted");
  const approvedCourses = countStatus(courseRows, "approved");
  const publishedCourses = countStatus(courseRows, "published");
  const submittedAssessments = countStatus(assessments, "submitted");
  const publishedAssessments = countStatus(assessments, "published");
  const pendingGrading = countStatus(attempts, "submitted");
  const passedAttempts = countStatus(attempts, "passed");
  const failedAttempts = countStatus(attempts, "failed");
  const gradedAttempts = passedAttempts + failedAttempts;
  const passRate = gradedAttempts ? Math.round((passedAttempts / gradedAttempts) * 100) : null;
  const activeEnrollments = enrollments.filter((entry) => entry.status === "active");
  const completedEnrollments = enrollments.filter((entry) => entry.status === "completed");
  const averageProgress = enrollments.length
    ? Math.round(enrollments.reduce((sum, entry) => sum + Math.max(0, Math.min(100, Number(entry.progress) || 0)), 0) / enrollments.length)
    : 0;

  const courseReports = courseRows.map((course) => {
    const courseModules = modules.filter((item) => item.course_id === course.id);
    const courseLessons = lessons.filter((item) => item.course_id === course.id);
    const liveLessons = courseLessons.filter((item) => item.status === "approved" || item.status === "published");
    const courseAssessments = assessments.filter((item) => item.course_id === course.id);
    const courseEnrollments = enrollments.filter((item) => item.course_id === course.id);
    const courseAttempts = attempts.filter((item) => courseAssessments.some((assessment) => assessment.id === item.assessment_id));
    const courseLessonIds = new Set(courseLessons.map((item) => item.id));
    const completedLessonRecords = lessonProgress.filter((item) => item.completed && courseLessonIds.has(item.lesson_id)).length;
    const pending = courseAttempts.filter((item) => item.status === "submitted").length;
    const passed = courseAttempts.filter((item) => item.status === "passed").length;
    const failed = courseAttempts.filter((item) => item.status === "failed").length;
    const graded = passed + failed;
    const readiness: string[] = [];
    if (!courseModules.length) readiness.push("No modules");
    if (!liveLessons.length) readiness.push("No approved lessons");
    if (!courseAssessments.length) readiness.push("No assessments");
    return {
      ...course,
      moduleCount: courseModules.length,
      lessonCount: courseLessons.length,
      liveLessonCount: liveLessons.length,
      assessmentCount: courseAssessments.length,
      pending,
      enrollmentCount: courseEnrollments.length,
      activeCount: courseEnrollments.filter((item) => item.status === "active").length,
      completedCount: courseEnrollments.filter((item) => item.status === "completed").length,
      averageProgress: courseEnrollments.length ? Math.round(courseEnrollments.reduce((sum, item) => sum + Math.max(0, Math.min(100, Number(item.progress) || 0)), 0) / courseEnrollments.length) : 0,
      completedLessonRecords,
      passRate: graded ? Math.round((passed / graded) * 100) : null,
      readiness,
    };
  });

  return (
    <main className="workspace admin-workspace">
      <header className="workspace-header">
        <Link className="brand" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>Academic administration</small></span></Link>
        <div className="workspace-header-actions"><Link className="header-cta" href="/assistant">AI assistant</Link>{profile.role === "super_admin" && <Link className="header-cta" href="/admin/grader-authorizations">Grader access</Link>}<Link className="header-cta" href="/instructor">Instructor studio</Link>{profile.role === "super_admin" && <Link className="header-cta" href="/instructor/ai-course-creator">iCourse Creator (ICC)</Link>}<Link className="header-cta" href="/dashboard?view=learner">Learner workspace</Link><Link className="header-cta" href="/profile">My profile</Link><Link className="header-cta" href="/settings">Settings & devices</Link><Link className="header-cta" href="/help">Help centre</Link><form action={logoutAction}><button className="header-cta" type="submit">Sign out</button></form></div><WorkspaceMobileMenu />
      </header>
      <section className="instructor-content">
        <div className="instructor-hero"><div><div className="eyebrow eyebrow-dark">IPROTRACKS · ACADEMIC GOVERNANCE</div><h1>Academic admin studio</h1><p>Monitor course quality, learner progress, assessment outcomes, and academic workflow. Final approval and publication remain with IPPN Super Admin.</p></div><span className="instructor-role">{profile.role.replace("_", " ").toUpperCase()}</span></div>
        <div className="admin-governance-links">{profile.role === "super_admin" && <Link className="button-primary" href="/admin/grader-authorizations">Manage graders · Grant / revoke access <span>↗</span></Link>}<Link className="header-cta" href="/admin/assessments">Assessment governance</Link><Link className="header-cta" href="/admin/certificates">Certificate governance</Link>{profile.role === "super_admin" && <Link className="header-cta" href="/admin/users">Member management</Link>}{["admin", "super_admin"].includes(profile.role) && <Link className="header-cta" href="/admin/payments">Payment verification</Link>}</div>
        {params.error && <div className="auth-alert error" role="alert">{params.error}</div>}

        <section className="academic-report-section">
          <div className="panel-eyebrow">ACADEMIC PERFORMANCE · LIVE RECORDS</div>
          <h2>Platform overview</h2>
          <div className="academic-metrics-grid">
            <article><span>COURSES SUBMITTED</span><strong>{submittedCourses}</strong><small>Awaiting academic workflow</small></article>
            <article><span>APPROVED · NOT LIVE</span><strong>{approvedCourses}</strong><small>Awaiting Super Admin publication</small></article>
            <article><span>PUBLISHED COURSES</span><strong>{publishedCourses}</strong><small>Visible in the catalogue</small></article>
            <article><span>ACTIVE ENROLMENTS</span><strong>{activeEnrollments.length}</strong><small>{completedEnrollments.length} completed enrolments</small></article>
            <article><span>AVERAGE LEARNER PROGRESS</span><strong>{averageProgress}%</strong><small>Across visible enrolment records</small></article>
            <article><span>ASSESSMENTS TO GRADE</span><strong>{pendingGrading}</strong><small>Submitted learner attempts</small></article>
            <article><span>ASSESSMENTS SUBMITTED</span><strong>{submittedAssessments}</strong><small>Awaiting academic review</small></article>
            <article><span>ASSESSMENTS PUBLISHED</span><strong>{publishedAssessments}</strong><small>Available to eligible learners</small></article>
            <article><span>ASSESSMENT PASS RATE</span><strong>{passRate === null ? "—" : passRate + "%"}</strong><small>{gradedAttempts} graded attempts · passed vs failed</small></article>
          </div>
          <p className="academic-report-note">Pass rate uses only attempts explicitly marked passed or failed. Submitted attempts awaiting manual grading are excluded. Figures reflect records visible to your current account permissions.</p>
        </section>

        <section className="academic-report-section">
          <div className="panel-eyebrow">COURSE QUALITY · MODERATION</div>
          <h2>Course readiness and learner outcomes</h2>
          <p className="panel-description">Use these indicators to spot incomplete course structures and support learners. Readiness flags are advisory and do not replace the formal review process.</p>
          {courseReports.length ? <div className="academic-course-report-list">{courseReports.map((course) => <article className="academic-course-report" key={course.id}>
            <div className="academic-course-report-heading"><div><span className="academic-course-category">{course.category || "Uncategorised"}</span><h3>{course.title}</h3></div><span className={"status-pill status-" + course.status}>{course.status.replace("_", " ")}</span></div>
            <div className="academic-course-report-stats"><span><strong>{course.moduleCount}</strong> modules</span><span><strong>{course.liveLessonCount}/{course.lessonCount}</strong> approved lessons</span><span><strong>{course.assessmentCount}</strong> assessments</span><span><strong>{course.enrollmentCount}</strong> enrolments</span><span><strong>{course.averageProgress}%</strong> average progress</span><span><strong>{course.pending}</strong> awaiting grading</span><span><strong>{course.passRate === null ? "—" : course.passRate + "%"}</strong> pass rate</span></div>
            {course.readiness.length > 0 ? <p className="academic-readiness-flags"><strong>Review attention:</strong> {course.readiness.join(" · ")}</p> : <p className="academic-readiness-ready">Course structure contains modules, approved lessons, and assessments.</p>}
            <div className="academic-course-report-footer"><small>{course.activeCount} active · {course.completedCount} completed enrolments · {course.completedLessonRecords} completed lesson records</small><Link href={"/admin/courses/" + course.id}>Open course review</Link></div>
          </article>)}</div> : <div className="catalog-empty catalog-empty-small"><p>No course records are currently visible in this workspace.</p></div>}
        </section>
        <section className="authoring-panel admin-queue-panel"><div className="panel-eyebrow">ASSESSMENT WORKFLOW</div><h2>Assessment moderation queue</h2><p className="panel-description">Inspect submitted assessment content and answer keys. Academic staff may return work for revision; final approval and publication are reserved for IPPN Super Admin.</p><div className="admin-governance-links"><Link className="header-cta" href="/admin/assessments">Open assessment review</Link><Link className="header-cta" href="/instructor">Open grading workspace</Link></div></section>
      </section>
    </main>
  );
}
