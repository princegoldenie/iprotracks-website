"use client";

import { useState } from "react";

export default function InviteSignupLink() {
  const [signupUrl, setSignupUrl] = useState("");
  const [copied, setCopied] = useState(false);

  async function copySignupLink() {
    const url = window.location.origin + "/signup";
    setSignupUrl(url);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return <div className="admin-invite-link"><div><strong>Share the signup link</strong><p>New members register themselves; their profile starts as a learner. Assign their access role after the account appears below.</p>{signupUrl&&<input aria-label="Signup link" readOnly value={signupUrl}/>}</div><button className="button-primary" type="button" onClick={copySignupLink}>{copied?"Link copied ✓":"Copy signup link ↗"}</button></div>;
}
