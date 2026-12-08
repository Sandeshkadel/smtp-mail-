import { NextResponse } from "next/server";
import { adminEmail, getSessionFromRequest } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(request) {
  const session = getSessionFromRequest(request);
  if (!session) return NextResponse.json({ authenticated: false }, { status: 401 });
  return NextResponse.json({ authenticated: true, user: { email: adminEmail() } }, {
    headers: { "Cache-Control": "no-store" }
  });
}
