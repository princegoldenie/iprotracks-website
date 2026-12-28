import type { EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const allowedTypes: EmailOtpType[] = ["signup", "email", "recovery", "invite", "magiclink", "email_change"];

function errorRedirect(origin: string, message: string) {
  return NextResponse.redirect(new URL("/login?error=" + encodeURIComponent(message), origin));
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const typeValue = requestUrl.searchParams.get("type");
  const code = requestUrl.searchParams.get("code");
  const nextValue = requestUrl.searchParams.get("next");
  // Keep recovery links on the password form; all other confirmation links go to the dashboard.
  const nextPath = nextValue === "/reset-password" ? "/reset-password" : "/dashboard";

  const supabase = await createClient();

  if (code) {
    // Recovery codes must be exchanged in the browser context that owns the PKCE verifier cookie.
    // Forward the one-time code to the reset form for browser-side exchange.
    if (nextPath === "/reset-password") {
      const resetUrl = new URL(nextPath, requestUrl.origin);
      resetUrl.searchParams.set("code", code);
      return NextResponse.redirect(resetUrl);
    }

    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return errorRedirect(requestUrl.origin, "This email link could not be verified or has expired. Request a fresh link.");
    }
    return NextResponse.redirect(new URL(nextPath, requestUrl.origin));
  }

  if (!tokenHash || !typeValue || !allowedTypes.includes(typeValue as EmailOtpType)) {
    return errorRedirect(requestUrl.origin, "This email link is invalid or expired. Request a new one.");
  }

  const { error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: typeValue as EmailOtpType,
  });

  if (error) {
    return errorRedirect(requestUrl.origin, "Email verification failed or this link has expired. Request a fresh link.");
  }

  return NextResponse.redirect(new URL(nextPath, requestUrl.origin));
}
