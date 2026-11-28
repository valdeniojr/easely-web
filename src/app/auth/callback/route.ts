import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const requestedNext = requestUrl.searchParams.get("next");
  const next =
    requestedNext?.startsWith("/") && !requestedNext.startsWith("//")
      ? requestedNext
      : "/overview";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const appUrl =
        process.env.NEXT_PUBLIC_APP_URL ?? requestUrl.origin;
      const response = NextResponse.redirect(new URL(next, appUrl));
      if (next === "/update-password") {
        response.cookies.set("password-recovery", "1", {
          httpOnly: true,
          secure: requestUrl.protocol === "https:",
          sameSite: "lax",
          path: "/update-password",
          maxAge: 10 * 60,
        });
      }
      return response;
    }
  }

  if (requestedNext === "/update-password") {
    const recoveryUrl = new URL("/forget-password", requestUrl.origin);
    recoveryUrl.searchParams.set("error", "recovery-link");
    return NextResponse.redirect(recoveryUrl);
  }

  const signInUrl = new URL("/sign-in", requestUrl.origin);
  signInUrl.searchParams.set("error", "auth-callback");
  return NextResponse.redirect(signInUrl);
}
