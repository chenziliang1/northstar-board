create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  description text not null default '',
  status text not null check (status in ('todo', 'in_progress', 'in_review', 'done')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  due_date date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
before update on public.tasks
for each row
execute function public.set_updated_at();

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  color text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.labels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  color text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.task_assignees (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  task_id uuid not null references public.tasks (id) on delete cascade,
  member_id uuid not null references public.team_members (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (task_id, member_id)
);

create table if not exists public.task_labels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  task_id uuid not null references public.tasks (id) on delete cascade,
  label_id uuid not null references public.labels (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (task_id, label_id)
);

create table if not exists public.task_comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  task_id uuid not null references public.tasks (id) on delete cascade,
  body text not null check (char_length(trim(body)) > 0),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.task_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  task_id uuid not null references public.tasks (id) on delete cascade,
  body text not null check (char_length(trim(body)) > 0),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_tasks_user_id on public.tasks (user_id);
create index if not exists idx_team_members_user_id on public.team_members (user_id);
create index if not exists idx_labels_user_id on public.labels (user_id);
create index if not exists idx_task_assignees_user_id on public.task_assignees (user_id);
create index if not exists idx_task_assignees_task_id on public.task_assignees (task_id);
create index if not exists idx_task_labels_user_id on public.task_labels (user_id);
create index if not exists idx_task_labels_task_id on public.task_labels (task_id);
create index if not exists idx_task_comments_user_id on public.task_comments (user_id);
create index if not exists idx_task_comments_task_id on public.task_comments (task_id);
create index if not exists idx_task_activity_user_id on public.task_activity (user_id);
create index if not exists idx_task_activity_task_id on public.task_activity (task_id);

alter table public.tasks enable row level security;
alter table public.team_members enable row level security;
alter table public.labels enable row level security;
alter table public.task_assignees enable row level security;
alter table public.task_labels enable row level security;
alter table public.task_comments enable row level security;
alter table public.task_activity enable row level security;

drop policy if exists "tasks_select_own" on public.tasks;
create policy "tasks_select_own"
on public.tasks
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "tasks_insert_own" on public.tasks;
create policy "tasks_insert_own"
on public.tasks
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "tasks_update_own" on public.tasks;
create policy "tasks_update_own"
on public.tasks
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "tasks_delete_own" on public.tasks;
create policy "tasks_delete_own"
on public.tasks
for delete
to authenticated
using (auth.uid() = user_id);

drop policy if exists "team_members_select_own" on public.team_members;
create policy "team_members_select_own"
on public.team_members
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "team_members_insert_own" on public.team_members;
create policy "team_members_insert_own"
on public.team_members
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "team_members_update_own" on public.team_members;
create policy "team_members_update_own"
on public.team_members
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "team_members_delete_own" on public.team_members;
create policy "team_members_delete_own"
on public.team_members
for delete
to authenticated
using (auth.uid() = user_id);

drop policy if exists "labels_select_own" on public.labels;
create policy "labels_select_own"
on public.labels
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "labels_insert_own" on public.labels;
create policy "labels_insert_own"
on public.labels
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "labels_update_own" on public.labels;
create policy "labels_update_own"
on public.labels
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "labels_delete_own" on public.labels;
create policy "labels_delete_own"
on public.labels
for delete
to authenticated
using (auth.uid() = user_id);

drop policy if exists "task_assignees_select_own" on public.task_assignees;
create policy "task_assignees_select_own"
on public.task_assignees
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "task_assignees_insert_own" on public.task_assignees;
create policy "task_assignees_insert_own"
on public.task_assignees
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "task_assignees_delete_own" on public.task_assignees;
create policy "task_assignees_delete_own"
on public.task_assignees
for delete
to authenticated
using (auth.uid() = user_id);

drop policy if exists "task_labels_select_own" on public.task_labels;
create policy "task_labels_select_own"
on public.task_labels
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "task_labels_insert_own" on public.task_labels;
create policy "task_labels_insert_own"
on public.task_labels
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "task_labels_delete_own" on public.task_labels;
create policy "task_labels_delete_own"
on public.task_labels
for delete
to authenticated
using (auth.uid() = user_id);

drop policy if exists "task_comments_select_own" on public.task_comments;
create policy "task_comments_select_own"
on public.task_comments
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "task_comments_insert_own" on public.task_comments;
create policy "task_comments_insert_own"
on public.task_comments
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "task_comments_delete_own" on public.task_comments;
create policy "task_comments_delete_own"
on public.task_comments
for delete
to authenticated
using (auth.uid() = user_id);

drop policy if exists "task_activity_select_own" on public.task_activity;
create policy "task_activity_select_own"
on public.task_activity
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "task_activity_insert_own" on public.task_activity;
create policy "task_activity_insert_own"
on public.task_activity
for insert
to authenticated
with check (auth.uid() = user_id);
