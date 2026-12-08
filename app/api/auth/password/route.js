import { NextResponse } from "next/server";
import { changeAdminPassword, getSessionFromRequest, sameOrigin } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request origin rejected." }, { status: 403 });
  if (!getSessionFromRequest(request)) return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  try {
    const body = await request.json();
    const currentPassword = String(body.currentPassword || "");
    const newPassword = String(body.newPassword || "");
    if (newPassword.length < 12) return NextResponse.json({ error: "The new password must contain at least 12 characters." }, { status: 400 });
    const ok = await changeAdminPassword(currentPassword, newPassword);
    if (!ok) return NextResponse.json({ error: "Your current password is incorrect." }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not update the password. Check private storage." }, { status: 503 });
  }
}
