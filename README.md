# Sinioo Agenda

A responsive workspace for agendas, weekly productivity insights, and PDF-ready documents, styled around Sinioo's monochrome identity.

The splash, welcome, and sign-in screens are a visual demo only. No account is created or verified.

## Run locally

Open `index.html` in a browser. No build step or server is required. If your browser restricts local storage for file URLs, start a local server from the project folder:

```powershell
py -m http.server 8000
```

Then open `http://localhost:8000`. Browser storage is isolated by origin, so the file URL and localhost keep separate copies of your data.

## Data storage

Agendas and documents are saved in this browser's local storage under `sinioo-agenda-v1`. They are not synced to other devices or shared with other team members. Clearing browser data will remove the saved workspace.

The Settings page lets you change the local display name and accent theme. Its sign-in screen is not security; do not use this version to protect sensitive team data.

The previously provisioned Supabase project and [`supabase-schema.sql`](./supabase-schema.sql) are retained, but this version of the app does not connect to them. Existing cloud data is not changed or imported.

## Features

- Dashboard with today's schedule, upcoming deadlines, and weekly progress.
- Agenda board with create, edit, complete, delete, date views, search, and status filters.
- Weekly analytics for created, completed, pending, overdue, and deadline progress, with larger color-coded daily status charts.
- Formatted document editor, preview, local saving, and PDF export through the browser's print dialog.
- Sinioo-inspired splash, welcome, and demo sign-in screens, plus local appearance settings.

To export a PDF, open a document, choose **Export PDF**, then select **Save as PDF** in the browser's print dialog.
