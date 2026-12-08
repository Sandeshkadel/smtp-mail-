import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { resendReady, resendApi } from "@/lib/mail";

export const runtime = "nodejs";

export async function GET(request) {
  if (!getSessionFromRequest(request)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!resendReady()) {
    return NextResponse.json({
      messages: [],
      configured: false,
      error: "Incoming mail is not connected. Add RESEND_API_KEY and RESEND_RECEIVE_ADDRESS in Vercel."
    });
  }

  try {
    const query = new URLSearchParams({ limit: "50", to: process.env.RESEND_RECEIVE_ADDRESS });
    const payload = await resendApi("/emails/receiving?" + query.toString());
    const messages = (payload.data || []).map((item) => ({
      id: item.id,
      from: item.from,
      to: item.to,
      cc: item.cc || [],
      subject: item.subject || "(no subject)",
      created_at: item.created_at,
      attachments: item.attachments || []
    }));
    return NextResponse.json({ messages, configured: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error.message || "Could not load the Resend inbox." }, { status: 502 });
  }
}
