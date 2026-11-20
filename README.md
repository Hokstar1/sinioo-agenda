# Sinioo Agenda

A responsive workspace for personal agendas, weekly productivity insights, and PDF-ready documents. No account or login is required.

## Run locally

Open `index.html` in a browser. No build step or server is required. If your browser restricts local storage for file URLs, start a local server from the project folder:

```powershell
py -m http.server 8000
```

Then open `http://localhost:8000`. Browser storage is isolated by origin, so the file URL and localhost keep separate copies of your data.

## Data storage

Agendas and documents are saved in this browser's local storage under `sinioo-agenda-v1`. They are not synced to other devices or shared with other team members. Clearing browser data will remove the saved workspace.

The previously provisioned Supabase project and [`supabase-schema.sql`](./supabase-schema.sql) are retained, but this version of the app does not connect to them. Existing cloud data is not changed or imported.

## Features

- Dashboard with today's schedule, upcoming deadlines, and weekly progress.
- Agenda board with create, edit, complete, delete, date views, search, and status filters.
- Weekly analytics for created, completed, pending, overdue, and deadline progress.
- Formatted document editor, preview, local saving, and PDF export through the browser's print dialog.

To export a PDF, open a document, choose **Export PDF**, then select **Save as PDF** in the browser's print dialog.
