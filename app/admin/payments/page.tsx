import Link from "next/link";
import { redirect } from "next/navigation";
import { approvePaymentAction, rejectPaymentAction } from "@/app/actions/admin";
import { logoutAction } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";

type Props = { searchParams: Promise<{ error?: string; notice?: string }> };

export default async function PaymentVerificationPage({ searchParams }: Props) {
  const messages = await searchParams;
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || !["admin", "super_admin"].includes(profile.role)) redirect("/admin");

  const { data: payments } = await supabase.from("payments")
    .select("id,user_id,course_id,full_name,amount,currency,reference,status,created_at,admin_note")
    .eq("status", "pending").order("created_at", { ascending: true });
  const courseIds = Array.from(new Set((payments || []).map((payment) => payment.course_id)));
  const userIds = Array.from(new Set((payments || []).map((payment) => payment.user_id)));
  const { data: courses } = courseIds.length ? await supabase.from("courses").select("id,title").in("id", courseIds) : { data: [] };
  const { data: profiles } = userIds.length ? await supabase.from("profiles").select("id,email").in("id", userIds) : { data: [] };
  const courseNames = new Map((courses || []).map((course) => [course.id, course.title]));
  const emails = new Map((profiles || []).map((item) => [item.id, item.email]));

  return (
    <main className="workspace admin-workspace">
      <header className="workspace-header"><Link className="brand" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>Finance verification</small></span></Link><div className="workspace-header-actions"><Link className="header-cta" href="/admin">Academic admin</Link><form action={logoutAction}><button className="header-cta" type="submit">Sign out ↗</button></form></div></header>
      <section className="instructor-content">
        <Link className="back-link" href="/admin">← Back to academic admin studio</Link>
        <div className="instructor-hero"><div><div className="eyebrow eyebrow-dark">IPROTRACKS · FINANCE GOVERNANCE</div><h1>Payment verification</h1><p>Verify bank-transfer references and approve paid-course enrollments. Only finance administrators and super administrators can access this queue.</p></div><span className="instructor-role">{profile.role.replace("_"," ").toUpperCase()}</span></div>
        {messages.error&&<div className="auth-alert error" role="alert">{messages.error}</div>}{messages.notice&&<div className="auth-alert" role="status">{messages.notice}</div>}
        <section className="authoring-panel payment-queue-panel"><div className="panel-eyebrow">PENDING TRANSFERS</div><h2>Verification queue <span className="lesson-count">{payments?.length||0}</span></h2><p className="panel-description">Confirm that the transfer reference matches the academy’s bank record and the course fee before approving.</p>
          {payments?.length?<div className="payment-queue-list">{payments.map((payment)=><article className="payment-queue-card" key={payment.id}><div className="payment-queue-details"><div className="payment-card-head"><span className="panel-eyebrow">TRANSFER REFERENCE</span><span className="status-pill status-pending">PENDING</span></div><h3>{courseNames.get(payment.course_id)||"Course"}</h3><div className="payment-reference-value">{payment.reference}</div><div className="payment-student-meta"><span><strong>Learner</strong>{payment.full_name||"Name not provided"}</span><span><strong>Email</strong>{emails.get(payment.user_id)||"Email unavailable"}</span><span><strong>Amount</strong>{payment.currency} {Number(payment.amount).toLocaleString("en-NG")}</span><span><strong>Submitted</strong>{payment.created_at?new Date(payment.created_at).toLocaleString("en-NG"):"—"}</span></div><Link className="review-course-link" href={"/admin/courses/"+payment.course_id}>Review course ↗</Link></div><div className="payment-actions"><form action={approvePaymentAction}><input type="hidden" name="paymentId" value={payment.id}/><button className="button-primary" type="submit">Verify & enroll <span>✓</span></button></form><form className="review-return-form" action={rejectPaymentAction}><input type="hidden" name="paymentId" value={payment.id}/><label>Reject with feedback<textarea name="adminNote" rows={3} minLength={4} maxLength={2000} placeholder="Explain why this transfer reference could not be verified." required/></label><button className="button-quiet review-return-button" type="submit">Reject payment ↗</button></form></div></article>)}</div>:<div className="catalog-empty catalog-empty-small"><p>There are no pending payment references. New requests will appear here after learners submit transfer details.</p></div>}
        </section>
      </section>
    </main>
  );
}
