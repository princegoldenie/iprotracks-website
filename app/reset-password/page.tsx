import Link from "next/link";
import ResetPasswordForm from "./reset-password-form";

export default function ResetPasswordPage(){
 return <main className="auth-shell"><section className="auth-brand-panel"><Link className="brand" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>iProTracks</small></span></Link><div className="auth-panel-heading"><div className="eyebrow">ACCOUNT RECOVERY</div><h1>Secure your account.<br/><em>Continue your journey.</em></h1><p>Use the recovery link sent to your email to choose a new password.</p></div><div className="hero-note"><span className="note-line"/>Blazing The Trail.</div></section><section className="auth-main"><ResetPasswordForm/></section></main>;
}
