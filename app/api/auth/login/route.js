import { NextResponse } from "next/server";
import { adminEmail, createSessionToken, sameOrigin, setSessionCookie, verifyAdminLogin } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request origin rejected." }, { status: 403 });
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!email || !password) return NextResponse.json({ error: "Enter your email address and password." }, { status: 400 });
    const valid = await verifyAdminLogin(email, password);
    if (!valid) return NextResponse.json({ error: "The email address or password is incorrect." }, { status: 401 });
    const response = NextResponse.json({ ok: true, user: { email: adminEmail() } });
    setSessionCookie(response, createSessionToken(adminEmail()));
    return response;
  } catch (error) {
    return NextResponse.json({
      error: error.message?.includes("Blob") || error.message?.includes("SESSION_SECRET")
        ? error.message
        : "Sign-in is temporarily unavailable. Check the Vercel storage and app settings."
    }, { status: 503 });
  }
}
