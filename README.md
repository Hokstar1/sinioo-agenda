# Sinioo Agenda

A responsive workspace for agendas, weekly productivity insights, and PDF-ready documents, styled around Sinioo's monochrome identity.

The splash leads to a local profile setup screen. It does not create an online account or verify an email.

## Run locally

Open `index.html` in a browser. No build step or server is required. If your browser restricts local storage for file URLs, start a local server from the project folder:

```powershell
py -m http.server 8000
```

Then open `http://localhost:8000`. Browser storage is isolated by origin, so the file URL and localhost keep separate copies of your data.

## Data storage

Agendas and documents are saved in this browser's local storage under `sinioo-agenda-v1`. Profile details, the optional profile photo, accent theme, and dark-mode preference are saved locally under `sinioo-agenda-preferences-v1`. They are not synced to other devices or shared with other team members. Clearing browser data will remove the saved workspace.

The Settings page lets you change the local display name, profile photo, accent theme, and light/dark mode. The local profile setup is not authentication; do not use this version to protect sensitive team data.

The previously provisioned Supabase project and [`supabase-schema.sql`](./supabase-schema.sql) are retained, but this version of the app does not connect to them. Existing cloud data is not changed or imported.

## Features

- Dashboard with Today's Focus, a weekly schedule, upcoming deadlines, and at-a-glance statistics.
- Agenda board with create, edit, complete, delete, date views, search, and status filters.
- Dedicated color-coded calendar for activities and deadlines, with selected-day details and an expandable monthly completion gauge. Selecting a day also filters the agenda board.
- Analytics summary cards open the exact agendas counted in each category.
- Navigation stays visible across sections until collapsed with the menu toggle; a back arrow returns to the previous section.
- Weekly analytics for created, completed, pending, overdue, and deadline progress, with clickable summary cards that reveal their matching agendas and color-coded daily charts.
- Formatted document editor, preview, local saving, and PDF export through the browser's print dialog.
- Sinioo splash, welcome, and local profile setup screens, plus profile-photo and appearance settings.

To export a PDF, open a document, choose **Export PDF**, then select **Save as PDF** in the browser's print dialog.
