# Sandesh Mail Console

A private webmail-style console for info@sandeshkadel.dev.

## Features

- Private email/password login
- HTTP-only signed session cookie
- Password hashing using scrypt
- Outgoing mail through SMTP2GO on port 2525 with STARTTLS
- Incoming messages through Resend Receiving API
- Sent-message history in a private Vercel Blob store
- Compose, reply, CC, BCC, and attachments
- Responsive desktop and mobile dashboard
- No provider credentials or plaintext passwords in the repository

## Deploy

Import this repository into Vercel as a Next.js project, create a **Private** Vercel Blob store and connect it to the project, then configure the environment variables listed in .env.example.

See docs/DEPLOYMENT.md for the full provider and DNS setup guide.

## Important

Name.com Email Forwarding is not IMAP/POP mailbox hosting. For inbound mail in this app, forward info@sandeshkadel.dev to the unique Resend-managed receiving address and configure RESEND_API_KEY plus RESEND_RECEIVE_ADDRESS in Vercel. This lets you keep the existing Name.com MX records.

SMTP2GO only handles outgoing mail. Create separate SMTP credentials in SMTP2GO under Sending → SMTP Users.
