import Link from "next/link";
import { requestPasswordResetAction } from "@/app/actions/auth";

type Props={searchParams:Promise<{error?:string;notice?:string}>};

export default async function ForgotPasswordPage({searchParams}:Props){
 const params=await searchParams;
 return <main className="auth-shell"><section className="auth-brand-panel"><Link className="brand" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>iProTracks</small></span></Link><div className="auth-panel-heading"><div className="eyebrow">ACCOUNT RECOVERY</div><h1>Find your way<br/><em>back to learning.</em></h1><p>Request a secure password-reset link for your registered email address.</p></div><div className="hero-note"><span className="note-line"/>Learn anytime, anywhere — while earning.</div></section><section className="auth-main"><div className="auth-form-card"><div className="eyebrow eyebrow-dark">RESET ACCESS</div><h2>Forgot password?</h2><p className="auth-subtitle">If an account exists, we will send a reset link.</p>{params.error&&<div className="auth-alert error" role="alert">{params.error}</div>}{params.notice&&<div className="auth-alert" role="status">{params.notice}</div>}<form className="auth-form" action={requestPasswordResetAction}><label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required/></label><button className="button-primary" type="submit">Send reset link <span>↗</span></button></form><p className="auth-footnote"><Link href="/login">← Back to sign in</Link></p></div></section></main>;
}
