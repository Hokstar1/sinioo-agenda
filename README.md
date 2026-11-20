# Sinioo Agenda

A responsive workspace for personal agendas, weekly productivity insights, and PDF-ready documents. Supabase provides PostgreSQL storage, email OTP authentication, and row-level access controls so members only see their own data.

## Supabase setup status

The Supabase project is provisioned in **Hokstar1's Org** on the Free plan, in **West EU (Ireland)** (project ref `riefvdwgatwpzwspdilm`). The agenda/document tables and row-level security policies are installed, the app's public project URL/key are set in [`supabase-config.js`](./supabase-config.js), and local auth URLs use `http://localhost:8000`.

The project has email sign-in enabled and public sign-ups disabled. Approved Gmail addresses must be invited under **Authentication → Users** before they can sign in; the app intentionally does not allow arbitrary account creation.

**Email OTP delivery still needs a custom SMTP provider.** Supabase will not let you edit the sign-in email template until SMTP is configured. Set up a provider such as Resend or Postmark under **Authentication → Emails → SMTP Settings**, verify its sender domain, then edit **Magic link or OTP** to include the six-digit `{{ .Token }}` code. Do not use a Supabase `service_role`/secret key in the app. A Gmail address is the recipient; Gmail is not the SMTP service.

When deploying the app, update **Authentication → URL Configuration** with the deployed site URL and redirect URL.

## Run locally

Serve the project over HTTP (the Supabase auth flow does not work reliably from a `file://` URL). From the project folder run:

```powershell
py -m http.server 8000
```

Open `http://localhost:8000`. No build step is required. Without valid Supabase settings, the app shows a setup notice instead of opening an unauthenticated workspace.

## Features

- Dashboard with today's schedule, upcoming deadlines, and weekly progress.
- Agenda board with create, edit, complete, delete, date views, search, and status filters.
- Weekly analytics for created, completed, pending, overdue, and deadline progress.
- Formatted document editor, preview, account-backed saving, and PDF export through the browser's print dialog.
- Email one-time-code sign-in, responsive layouts, and per-user PostgreSQL data protected by row-level security.

## Data and access

Agendas and documents are stored in the Supabase project's PostgreSQL database. Every row is associated with its owner; row-level security policies restrict reads and writes to that signed-in user. Existing browser-local demo data is not automatically uploaded and remains separate from the cloud database.

To export a PDF, open a document, choose **Export PDF**, then select **Save as PDF** in the browser's print dialog.
