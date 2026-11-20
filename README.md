# Sinioo Agenda

A responsive workspace for personal agendas, weekly productivity insights, and PDF-ready documents. Supabase provides PostgreSQL storage, email OTP authentication, and row-level access controls so members only see their own data.

## Set up Supabase

1. Create a Supabase project in the Sinioo organization, in a region appropriate for your team.
2. In the Supabase SQL Editor, run [`supabase-schema.sql`](./supabase-schema.sql) once. It creates the agenda and document tables and enables row-level security policies scoped to each authenticated user.
3. In **Project Settings → API**, copy the Project URL and the **publishable** key (or legacy `anon` key) into `url` and `anonKey` in [`supabase-config.js`](./supabase-config.js). These client values are public; never put a `service_role` key in the app.
4. In **Authentication → Providers → Email**, enable email sign-in. In **Authentication → Email Templates**, configure the sign-in email template to show the six-digit `{{ .Token }}` code. Set your local and production app URLs under **Authentication → URL Configuration**.
5. To keep this internal, turn off open sign-ups and invite approved Sinioo member email addresses under **Authentication → Users**. Members can use their Gmail address if it has been invited. The app does not create accounts from arbitrary email addresses.
6. For production delivery, configure a trusted custom SMTP provider in Supabase (for example, Resend or Postmark) and verify your sender domain. Supabase's default email service has restrictive sending limits; Gmail is the recipient mailbox, not the app's SMTP server.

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
