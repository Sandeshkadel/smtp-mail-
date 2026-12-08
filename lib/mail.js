import nodemailer from "nodemailer";

export function smtpReady() {
  return Boolean(
    process.env.SMTP2GO_USERNAME &&
    process.env.SMTP2GO_PASSWORD &&
    process.env.SMTP2GO_HOST
  );
}

export async function sendThroughSmtp2go({ to, cc, bcc, subject, text, html, attachments, inReplyTo }) {
  if (!smtpReady()) {
    throw new Error("SMTP2GO is not configured. Add SMTP2GO_USERNAME and SMTP2GO_PASSWORD in Vercel Environment Variables.");
  }

  const port = Number(process.env.SMTP2GO_PORT || 2525);
  const secure = port === 465 || port === 8465 || port === 443;
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP2GO_HOST || "mail.smtp2go.com",
    port,
    secure,
    requireTLS: !secure,
    auth: {
      user: process.env.SMTP2GO_USERNAME,
      pass: process.env.SMTP2GO_PASSWORD
    },
    tls: { minVersion: "TLSv1.2" },
    connectionTimeout: 12000,
    greetingTimeout: 12000,
    socketTimeout: 25000
  });

  const from = process.env.SMTP_FROM || "info@sandeshkadel.dev";
  const message = {
    from: { name: "Sandesh Kadel", address: from },
    to,
    cc: cc || undefined,
    bcc: bcc || undefined,
    subject,
    text,
    html,
    attachments: attachments || []
  };

  if (inReplyTo) {
    message.inReplyTo = inReplyTo;
    message.references = [inReplyTo];
  }

  try {
    return await transporter.sendMail(message);
  } finally {
    transporter.close();
  }
}

export function resendReady() {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_RECEIVE_ADDRESS);
}

export async function resendApi(path) {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("Resend is not configured. Add RESEND_API_KEY in Vercel Environment Variables.");
  }

  const response = await fetch("https://api.resend.com" + path, {
    headers: {
      Authorization: "Bearer " + process.env.RESEND_API_KEY,
      Accept: "application/json"
    },
    cache: "no-store"
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || data.name || "Resend request failed (" + response.status + ").");
  }
  return data;
}
