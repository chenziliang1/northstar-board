# firstname_lastname_task_manager_assessment

> Replace the filename and the two placeholder links before final submission.

## Solution overview

Northstar Board is a polished Kanban-style task manager designed for guest users. The app automatically creates an anonymous user session with Supabase Auth, scopes all data to the current guest user, and presents work across four default columns: To Do, In Progress, In Review, and Done.

The product direction was intentionally closer to Linear and Asana than a generic to-do list. I focused on a warm editorial layout, stronger typography, tactile cards, and clear status hierarchy so the experience feels like a real product rather than a coding exercise.

## Design decisions

- Used a premium, glassy editorial layout with a soft warm background instead of a plain dashboard shell.
- Treated the summary, filters, team roster, and label creation as first-class tools rather than hiding them.
- Kept the board horizontally scrollable on smaller screens so each column still has enough width to feel usable.
- Made task cards compact but informative by surfacing priority, due date urgency, labels, assignees, and comment count directly on the card.
- Used a right-side detail drawer so tasks can be edited without losing the board context.

## Core requirements completed

- Kanban board with default columns: To Do, In Progress, In Review, Done
- Drag-and-drop task movement between columns
- Task creation with title, description, priority, due date, assignees, and labels
- Clear loading and error states
- Anonymous guest account support through Supabase Auth
- Row Level Security so each guest only sees their own data
- Supabase-backed persistence for tasks and related entities
- Real Supabase project connected and verified locally

## Advanced features completed

- Team members and assignees
- Task comments
- Task activity log
- Labels and tags
- Due date urgency indicators
- Search and filtering
- Board summary stats

## Live app

- Live URL: `ADD_DEPLOYED_URL_HERE`

## GitHub repository

- Repository URL: `ADD_REPOSITORY_URL_HERE`

## Database schema

The full SQL schema is included in [`supabase/schema.sql`](../supabase/schema.sql).

High-level tables:

- `tasks`
- `team_members`
- `labels`
- `task_assignees`
- `task_labels`
- `task_comments`
- `task_activity`

All tables have RLS enabled and are scoped by `user_id = auth.uid()`.

Supabase setup completed for this project:

- Anonymous sign-in enabled
- Public anon key used in the frontend only
- Schema executed successfully in the linked Supabase project

## Local setup instructions

1. Copy `.env.example` to `.env`
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
3. Enable anonymous auth in Supabase
4. Run `supabase/schema.sql`
5. Install dependencies with `npm install`
6. Start with `npm run dev`
7. If Node is not installed globally, use `.\run-dev.ps1`

## Security notes

- The frontend uses only the public Supabase anon key
- The service role key is never required in the client
- RLS is enabled across all user-owned tables
- Guest data is isolated by `user_id`

## Tradeoffs

- I used direct frontend-to-Supabase calls instead of adding a separate backend API to keep the architecture lean and shipping-focused for the timebox.
- Drag-and-drop prioritizes reliable status movement over persisted card ordering within the same column.
- Demo mode was added so the interface can still be reviewed without secrets, but the final assessment deployment should point to a real Supabase project.

## What I would improve with more time

- Persist manual card ordering within a column
- Add richer member avatars and upload support
- Add task deletion, archiving, and confirmation flows
- Add optimistic syncing for comments and task edits
- Split the bundle further with route- or component-level code splitting

## Verification summary

- Local development run completed successfully
- Production build completed successfully
- Lint completed successfully
- Supabase live mode confirmed after schema setup and auth configuration
