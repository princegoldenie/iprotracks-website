import Link from "next/link";
import {notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";

type Props={params:Promise<{code:string}>};
const codePattern=/^IPPN-[0-9]{4}-[A-F0-9]{16}$/i;

export default async function VerifyCertificatePage({params}:Props){
 const {code}=await params;const normalized=code.toUpperCase();if(!codePattern.test(normalized))notFound();
 const supabase=await createClient();const {data,error}=await supabase.rpc("verify_course_certificate",{target_certificate_code:normalized});
 const record=data?.[0];if(error||!record)notFound();
 const valid=record.status==="issued";
 return <main className="certificate-verification-page"><header className="certificate-page-header"><Link className="brand" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>Global Academy</small></span></Link><Link className="header-cta" href="/courses">Explore courses ↗</Link></header><section className={"verification-card "+(valid?"verification-valid":"verification-revoked")}><div className="verification-status-mark">{valid?"✓":"!"}</div><div className="eyebrow">IPPN GLOBAL ACADEMY · CERTIFICATE VERIFICATION</div><h1>{valid?"Certificate verified":"Certificate revoked"}</h1><p className="verification-lead">{valid?"This certificate record is authentic and currently valid in the IPPN Global Academy records.":"This certificate record exists, but its issued status has been revoked by academic administration."}</p><div className="verification-record"><div><span>CERTIFICATE HOLDER</span><strong>{record.holder_name}</strong></div><div><span>COURSE COMPLETED</span><strong>{record.course_title}</strong></div><div><span>DATE OF ISSUE</span><strong>{new Date(record.issued_at).toLocaleDateString("en-NG",{year:"numeric",month:"long",day:"numeric"})}</strong></div><div><span>VERIFICATION CODE</span><strong className="verification-code">{record.certificate_code}</strong></div></div><div className="verification-footer"><span>IPPN Global Academy Ltd.</span><span>Blazing The Trail.</span></div></section><p className="verification-disclaimer">Verification confirms the certificate's status in the Academy's digital records. For further enquiries, contact IPPN Global Academy.</p></main>;
}
