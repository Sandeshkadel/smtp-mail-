import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { listJson } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(request) {
  if (!getSessionFromRequest(request)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const messages = await listJson("mail-console/sent/", 80);
    messages.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    return NextResponse.json({ messages }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error.message || "Sent history is unavailable." }, { status: 503 });
  }
}
