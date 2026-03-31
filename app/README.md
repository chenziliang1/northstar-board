# Northstar Board

A polished Kanban task board built for the Next Play Games Software Development assessment.

## What is included

- Anonymous guest sessions with Supabase Auth when env vars are configured
- Demo mode fallback with local persistence so the UI still works without Supabase keys
- Kanban board with drag-and-drop status changes
- Task creation with title, description, priority, due date, assignees, and labels
- Task detail drawer with inline editing
- Comments timeline
- Activity log timeline
- Team member creation and assignment
- Label creation and filtering
- Search, filtering, summary stats, overdue indicators, and responsive layout

## Tech stack

- React 19
- TypeScript
- Vite
- Supabase JS
- dnd-kit
- date-fns
- Lucide icons

## Local setup

1. Install dependencies:

```bash
npm install
```

2. Copy the env template:

```bash
cp .env.example .env
```

3. Create a Supabase project and paste your values into `.env`:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

4. In Supabase:

- Enable Anonymous sign-ins in Auth
- Run [`supabase/schema.sql`](./supabase/schema.sql)

5. Start the app:

```bash
npm run dev
```

If Node.js is not installed globally on your machine, this workspace also includes local helper scripts:

```powershell
.\run-dev.ps1
.\run-build.ps1
```

## Demo mode

If `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are missing, the app automatically falls back to local demo mode. This is useful for visual review, but the assessment submission should use a real Supabase project so guest auth and RLS are fully demonstrated.

## Build checks

```bash
npm run lint
npm run build
```

## Deployment

This app is ready for static hosting on:

- Vercel
- Netlify
- Cloudflare Pages

For Vercel or Netlify, use the `app` directory as the project root if you connect the repository from the workspace root.

## Assessment handoff

Use [`docs/assessment-deliverable.md`](./docs/assessment-deliverable.md) as the base document for the final PDF or DOCX submission.

Helpful final handoff files:

- [`docs/deployment-and-submission-checklist.md`](./docs/deployment-and-submission-checklist.md)
- [`docs/firstname_lastname_task_manager_assessment.docx`](./docs/firstname_lastname_task_manager_assessment.docx)
- [`docs/firstname_lastname_task_manager_assessment.html`](./docs/firstname_lastname_task_manager_assessment.html)

To regenerate the exported deliverables:

```powershell
.\docs\export-deliverable.ps1
```
