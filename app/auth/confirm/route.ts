import type { EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const allowedTypes: EmailOtpType[] = ["signup", "email", "recovery", "invite", "magiclink", "email_change"];

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const typeValue = requestUrl.searchParams.get("type");
  const nextValue = requestUrl.searchParams.get("next");
  const nextPath = nextValue === "/reset-password" ? "/reset-password" : "/dashboard";

  if (!tokenHash || !typeValue || !allowedTypes.includes(typeValue as EmailOtpType)) {
    return NextResponse.redirect(new URL("/login?error=This%20email%20link%20is%20invalid%20or%20expired.%20Request%20a%20new%20one.", requestUrl.origin));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: typeValue as EmailOtpType,
  });

  if (error) {
    return NextResponse.redirect(new URL("/login?error=Email%20verification%20failed.%20Request%20a%20fresh%20link.", requestUrl.origin));
  }

  return NextResponse.redirect(new URL(nextPath, requestUrl.origin));
}
