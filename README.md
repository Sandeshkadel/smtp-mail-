# Sandesh Mail Console

A private, Vercel-deployable custom-domain mail console for `info@sandeshkadel.dev`.

## Stack
- Next.js App Router on Vercel
- SMTP2GO SMTP relay for outbound email
- Resend Receiving API for inbound mail
- Private Vercel Blob storage for admin credentials and sent-message history

## Security
- Credentials are configured as Vercel environment variables and are never committed to source control.
- Admin passwords are stored as scrypt hashes in private Blob storage.
- Session cookies are HTTP-only, Secure in production, and SameSite=Strict.

See `docs/DEPLOYMENT.md` for configuration, DNS forwarding, and deployment instructions.
