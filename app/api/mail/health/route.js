import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { resendReady, smtpReady } from "@/lib/mail";

export const runtime = "nodejs";

export async function GET(request) {
  if (!getSessionFromRequest(request)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  return NextResponse.json({
    email: process.env.SMTP_FROM || "info@sandeshkadel.dev",
    smtpConfigured: smtpReady(),
    resendConfigured: resendReady(),
    storageConfigured: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    initialPasswordBootstrapAvailable: Boolean(process.env.INITIAL_ADMIN_PASSWORD_HASH)
  }, { headers: { "Cache-Control": "no-store" } });
}
