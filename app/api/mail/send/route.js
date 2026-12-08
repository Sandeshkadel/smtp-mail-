import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionFromRequest, sameOrigin } from "@/lib/auth";
import { sendThroughSmtp2go } from "@/lib/mail";
import { writeJson } from "@/lib/storage";

export const runtime = "nodejs";
export const maxDuration = 30;

function splitRecipients(value) {
  return String(value || "").split(/[;,]/).map((item) => item.trim()).filter(Boolean);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[character]));
}

export async function POST(request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request origin rejected." }, { status: 403 });
  if (!getSessionFromRequest(request)) return NextResponse.json({ error: "Your session has expired. Sign in again." }, { status: 401 });

  try {
    const form = await request.formData();
    const to = splitRecipients(form.get("to"));
    const cc = splitRecipients(form.get("cc"));
    const bcc = splitRecipients(form.get("bcc"));
    const subject = String(form.get("subject") || "").trim();
    const text = String(form.get("text") || "").trim();
    const inReplyTo = String(form.get("inReplyTo") || "").trim();

    if (!to.length || !subject || !text) return NextResponse.json({ error: "Recipient, subject and message are required." }, { status: 400 });
    if (to.length + cc.length + bcc.length > 10) return NextResponse.json({ error: "A message can have at most 10 recipients in total." }, { status: 400 });
    if (subject.length > 180 || text.length > 100000) return NextResponse.json({ error: "The subject or message is too long." }, { status: 400 });
    if (/[\r\n]/.test(subject)) return NextResponse.json({ error: "The subject contains invalid characters." }, { status: 400 });

    const files = form.getAll("attachments").filter((file) => file && typeof file === "object" && typeof file.arrayBuffer === "function" && file.size > 0);
    let totalBytes = 0;
    const attachments = [];
    for (const file of files) {
      totalBytes += file.size;
      if (totalBytes > 3 * 1024 * 1024) return NextResponse.json({ error: "Attachments must be 3 MB or smaller in total." }, { status: 413 });
      attachments.push({
        filename: file.name || "attachment",
        content: Buffer.from(await file.arrayBuffer()),
        contentType: file.type || "application/octet-stream"
      });
    }

    const html = "<div style='font-family:Arial,sans-serif;font-size:14px;line-height:1.65;color:#263125;white-space:pre-wrap'>" +
      escapeHtml(text).replace(/\n/g, "<br>") + "</div>";
    const result = await sendThroughSmtp2go({ to, cc, bcc, subject, text, html, attachments, inReplyTo: inReplyTo || undefined });

    const message = {
      id: randomUUID(),
      from: process.env.SMTP_FROM || "info@sandeshkadel.dev",
      to, cc, bcc, subject, text,
      createdAt: new Date().toISOString(),
      status: "accepted_by_smtp2go",
      messageId: result.messageId || null,
      accepted: result.accepted || [],
      rejected: result.rejected || [],
      attachments: attachments.map((file) => ({ filename: file.filename, contentType: file.contentType }))
    };
    await writeJson("mail-console/sent/" + message.id + ".json", message);
    return NextResponse.json({ ok: true, message: { id: message.id, status: message.status } });
  } catch (error) {
    const message = error.message || "Email sending failed.";
    const isConfig = message.includes("not configured") || message.includes("Blob storage");
    return NextResponse.json({
      error: isConfig ? message : "SMTP2GO could not accept the message. Check your SMTP2GO credentials and sender-domain verification."
    }, { status: isConfig ? 503 : 502 });
  }
}
