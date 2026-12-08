import { NextResponse } from "next/server";
import { clearSessionCookie, sameOrigin } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request origin rejected." }, { status: 403 });
  const response = NextResponse.json({ ok: true });
  clearSessionCookie(response);
  return response;
}
