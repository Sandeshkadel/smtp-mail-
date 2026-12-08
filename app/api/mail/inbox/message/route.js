import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { resendReady, resendApi } from "@/lib/mail";

export const runtime = "nodejs";
export const maxDuration = 20;

export async function GET(request) {
  if (!getSessionFromRequest(request)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!resendReady()) return NextResponse.json({ error: "Incoming mail is not configured." }, { status: 503 });

  const id = request.nextUrl.searchParams.get("id") || "";
  if (!/^[a-zA-Z0-9-]{10,80}$/.test(id)) return NextResponse.json({ error: "Invalid message ID." }, { status: 400 });

  try {
    const payload = await resendApi("/emails/receiving/" + encodeURIComponent(id));
    const message = payload.data || payload;
    const allowed = [process.env.RESEND_RECEIVE_ADDRESS, process.env.SMTP_FROM || "info@sandeshkadel.dev"]
      .filter(Boolean).map((value) => value.toLowerCase());
    const recipients = Array.isArray(message.to) ? message.to : [message.to].filter(Boolean);
    if (!recipients.some((recipient) => allowed.includes(String(recipient).toLowerCase()))) {
      return NextResponse.json({ error: "This message is not addressed to the configured receiving address." }, { status: 403 });
    }
    return NextResponse.json({ message }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error.message || "Could not retrieve this email." }, { status: 502 });
  }
}
