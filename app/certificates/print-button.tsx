"use client";

export default function CertificatePrintButton(){
 return <button className="button-primary certificate-print-button" type="button" onClick={()=>window.print()}>Print / Save as PDF <span>↗</span></button>;
}
