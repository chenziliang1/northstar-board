import { addDays } from 'date-fns'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import {
  DEMO_LABEL_TEMPLATES,
  DEMO_MEMBER_TEMPLATES,
  DEMO_TASK_TEMPLATES,
} from '../constants'
import type {
  BoardData,
  BoardRepository,
  Label,
  SessionInfo,
  Task,
  TaskActivity,
  TaskComment,
  TeamMember,
} from '../types'
import {
  compareIdArrays,
  formatLongDate,
  formatPriority,
  formatStatus,
  normalizeBoardDate,
} from './utils'

const DEMO_STORE_KEY = 'northstar-board-demo-v1'
const DEMO_USER_KEY = 'northstar-board-demo-user'

type TaskRow = {
  id: string
  user_id: string
  title: string
  description: string | null
  status: Task['status']
  priority: Task['priority']
  due_date: string | null
  created_at: string
  updated_at: string
}

type MemberRow = {
  id: string
  user_id: string
  name: string
  color: string
  created_at: string
}

type LabelRow = {
  id: string
  user_id: string
  name: string
  color: string
  created_at: string
}

type CommentRow = {
  id: string
  user_id: string
  task_id: string
  body: string
  created_at: string
}

type ActivityRow = {
  id: string
  user_id: string
  task_id: string
  body: string
  created_at: string
}

type TaskAssigneeRow = {
  id: string
  user_id: string
  task_id: string
  member_id: string
  created_at: string
}

type TaskLabelRow = {
  id: string
  user_id: string
  task_id: string
  label_id: string
  created_at: string
}

type DemoStore = BoardData & {
  userId: string
}

export function createBoardRepository(): BoardRepository {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim()
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

  if (url && anonKey) {
    const client = createClient(url, anonKey, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        persistSession: true,
      },
    })

    return createSupabaseBoardRepository(client)
  }

  return createDemoBoardRepository()
}

function createDemoBoardRepository(): BoardRepository {
  return {
    mode: 'demo',
    async initialize(): Promise<SessionInfo> {
      const userId = readDemoUserId()
      ensureDemoStore(userId)

      return {
        userId,
        mode: 'demo',
        note: 'Demo mode is active until VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are configured.',
      }
    },
    async loadBoard(userId) {
      return cloneBoardData(readDemoStore(userId))
    },
    async createTask(userId, input) {
      const store = readDemoStore(userId)
      const now = new Date().toISOString()
      const task: Task = {
        id: crypto.randomUUID(),
        userId,
        title: input.title.trim(),
        description: input.description.trim(),
        status: input.status,
        priority: input.priority,
        dueDate: normalizeBoardDate(input.dueDate),
        createdAt: now,
        updatedAt: now,
        assigneeIds: [...input.assigneeIds],
        labelIds: [...input.labelIds],
      }

      store.tasks.unshift(task)
      store.activity.unshift({
        id: crypto.randomUUID(),
        userId,
        taskId: task.id,
        body: 'Created task',
        createdAt: now,
      })

      writeDemoStore(store)
    },
    async updateTask(userId, previousTask, input) {
      const store = readDemoStore(userId)
      const taskIndex = store.tasks.findIndex((task) => task.id === previousTask.id)

      if (taskIndex === -1) {
        throw new Error('Task not found.')
      }

      const now = new Date().toISOString()
      const nextTask: Task = {
        ...store.tasks[taskIndex],
        title: input.title.trim(),
        description: input.description.trim(),
        status: input.status,
        priority: input.priority,
        dueDate: normalizeBoardDate(input.dueDate),
        updatedAt: now,
        assigneeIds: [...input.assigneeIds],
        labelIds: [...input.labelIds],
      }

      store.tasks[taskIndex] = nextTask
      store.activity.unshift(...buildActivityEntries(userId, previousTask, nextTask, now))
      writeDemoStore(store)
    },
    async createTeamMember(userId, input) {
      const store = readDemoStore(userId)
      store.teamMembers.unshift({
        id: crypto.randomUUID(),
        userId,
        name: input.name.trim(),
        color: input.color,
        createdAt: new Date().toISOString(),
      })
      writeDemoStore(store)
    },
    async createLabel(userId, input) {
      const store = readDemoStore(userId)
      store.labels.unshift({
        id: crypto.randomUUID(),
        userId,
        name: input.name.trim(),
        color: input.color,
        createdAt: new Date().toISOString(),
      })
      writeDemoStore(store)
    },
    async addComment(userId, taskId, body) {
      const store = readDemoStore(userId)
      const now = new Date().toISOString()

      store.comments.push({
        id: crypto.randomUUID(),
        userId,
        taskId,
        body: body.trim(),
        createdAt: now,
      })

      store.activity.unshift({
        id: crypto.randomUUID(),
        userId,
        taskId,
        body: 'Added a comment',
        createdAt: now,
      })

      writeDemoStore(store)
    },
  }
}

function createSupabaseBoardRepository(client: SupabaseClient): BoardRepository {
  return {
    mode: 'supabase',
    async initialize(): Promise<SessionInfo> {
      const { data: currentSession, error: sessionError } = await client.auth.getSession()

      if (sessionError) {
        throw sessionError
      }

      if (currentSession.session?.user.id) {
        return {
          userId: currentSession.session.user.id,
          mode: 'supabase',
        }
      }

      const { data, error } = await client.auth.signInAnonymously()

      if (error) {
        throw error
      }

      const userId = data.user?.id ?? data.session?.user.id

      if (!userId) {
        throw new Error('Anonymous session could not be created.')
      }

      return {
        userId,
        mode: 'supabase',
      }
    },
    async loadBoard(userId) {
      const [
        tasksResult,
        membersResult,
        labelsResult,
        assigneesResult,
        taskLabelsResult,
        commentsResult,
        activityResult,
      ] = await Promise.all([
        client
          .from('tasks')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false }),
        client
          .from('team_members')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false }),
        client
          .from('labels')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false }),
        client
          .from('task_assignees')
          .select('*')
          .eq('user_id', userId),
        client
          .from('task_labels')
          .select('*')
          .eq('user_id', userId),
        client
          .from('task_comments')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: true }),
        client
          .from('task_activity')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false }),
      ])

      throwIfError(tasksResult.error)
      throwIfError(membersResult.error)
      throwIfError(labelsResult.error)
      throwIfError(assigneesResult.error)
      throwIfError(taskLabelsResult.error)
      throwIfError(commentsResult.error)
      throwIfError(activityResult.error)

      const assigneesByTask = mapRelations(
        assigneesResult.data as TaskAssigneeRow[],
        'task_id',
        'member_id',
      )
      const labelsByTask = mapRelations(
        taskLabelsResult.data as TaskLabelRow[],
        'task_id',
        'label_id',
      )

      return {
        tasks: (tasksResult.data as TaskRow[]).map((row) => ({
          id: row.id,
          userId: row.user_id,
          title: row.title,
          description: row.description ?? '',
          status: row.status,
          priority: row.priority,
          dueDate: row.due_date,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          assigneeIds: assigneesByTask.get(row.id) ?? [],
          labelIds: labelsByTask.get(row.id) ?? [],
        })),
        teamMembers: (membersResult.data as MemberRow[]).map((row) => ({
          id: row.id,
          userId: row.user_id,
          name: row.name,
          color: row.color,
          createdAt: row.created_at,
        })),
        labels: (labelsResult.data as LabelRow[]).map((row) => ({
          id: row.id,
          userId: row.user_id,
          name: row.name,
          color: row.color,
          createdAt: row.created_at,
        })),
        comments: (commentsResult.data as CommentRow[]).map((row) => ({
          id: row.id,
          userId: row.user_id,
          taskId: row.task_id,
          body: row.body,
          createdAt: row.created_at,
        })),
        activity: (activityResult.data as ActivityRow[]).map((row) => ({
          id: row.id,
          userId: row.user_id,
          taskId: row.task_id,
          body: row.body,
          createdAt: row.created_at,
        })),
      }
    },
    async createTask(userId, input) {
      const now = new Date().toISOString()

      const { data: task, error: taskError } = await client
        .from('tasks')
        .insert({
          user_id: userId,
          title: input.title.trim(),
          description: input.description.trim() || null,
          status: input.status,
          priority: input.priority,
          due_date: normalizeBoardDate(input.dueDate),
          updated_at: now,
        })
        .select()
        .single()

      throwIfError(taskError)

      await Promise.all([
        syncTaskAssignees(client, userId, task.id, [], input.assigneeIds),
        syncTaskLabels(client, userId, task.id, [], input.labelIds),
        insertActivity(client, userId, task.id, ['Created task'], now),
      ])
    },
    async updateTask(userId, previousTask, input) {
      const now = new Date().toISOString()
      const nextTask: Task = {
        ...previousTask,
        title: input.title.trim(),
        description: input.description.trim(),
        status: input.status,
        priority: input.priority,
        dueDate: normalizeBoardDate(input.dueDate),
        updatedAt: now,
        assigneeIds: [...input.assigneeIds],
        labelIds: [...input.labelIds],
      }

      const { error: updateError } = await client
        .from('tasks')
        .update({
          title: nextTask.title,
          description: nextTask.description || null,
          status: nextTask.status,
          priority: nextTask.priority,
          due_date: nextTask.dueDate,
          updated_at: now,
        })
        .eq('id', previousTask.id)
        .eq('user_id', userId)

      throwIfError(updateError)

      await Promise.all([
        syncTaskAssignees(
          client,
          userId,
          previousTask.id,
          previousTask.assigneeIds,
          nextTask.assigneeIds,
        ),
        syncTaskLabels(
          client,
          userId,
          previousTask.id,
          previousTask.labelIds,
          nextTask.labelIds,
        ),
        insertActivity(
          client,
          userId,
          previousTask.id,
          buildActivityEntries(userId, previousTask, nextTask, now).map(
            (entry) => entry.body,
          ),
          now,
        ),
      ])
    },
    async createTeamMember(userId, input) {
      const { error } = await client.from('team_members').insert({
        user_id: userId,
        name: input.name.trim(),
        color: input.color,
      })

      throwIfError(error)
    },
    async createLabel(userId, input) {
      const { error } = await client.from('labels').insert({
        user_id: userId,
        name: input.name.trim(),
        color: input.color,
      })

      throwIfError(error)
    },
    async addComment(userId, taskId, body) {
      const now = new Date().toISOString()

      const { error: commentError } = await client.from('task_comments').insert({
        user_id: userId,
        task_id: taskId,
        body: body.trim(),
      })

      throwIfError(commentError)

      await insertActivity(client, userId, taskId, ['Added a comment'], now)
    },
  }
}

function readDemoUserId() {
  const existing = window.localStorage.getItem(DEMO_USER_KEY)

  if (existing) {
    return existing
  }

  const nextId = crypto.randomUUID()
  window.localStorage.setItem(DEMO_USER_KEY, nextId)
  return nextId
}

function ensureDemoStore(userId: string) {
  const raw = window.localStorage.getItem(DEMO_STORE_KEY)

  if (!raw) {
    const seeded = createDemoStore(userId)
    writeDemoStore(seeded)
    return
  }

  const parsed = JSON.parse(raw) as DemoStore

  if (parsed.userId !== userId) {
    writeDemoStore(createDemoStore(userId))
  }
}

function createDemoStore(userId: string): DemoStore {
  const now = new Date()
  const teamMembers: TeamMember[] = DEMO_MEMBER_TEMPLATES.map((member, index) => ({
    id: crypto.randomUUID(),
    userId,
    name: member.name,
    color: member.color,
    createdAt: addDays(now, -10 + index).toISOString(),
  }))

  const labels: Label[] = DEMO_LABEL_TEMPLATES.map((label, index) => ({
    id: crypto.randomUUID(),
    userId,
    name: label.name,
    color: label.color,
    createdAt: addDays(now, -8 + index).toISOString(),
  }))

  const tasks: Task[] = DEMO_TASK_TEMPLATES.map((task, index) => {
    const createdAt = addDays(now, -5 + index).toISOString()

    return {
      id: crypto.randomUUID(),
      userId,
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      dueDate: addDays(now, task.dueInDays).toISOString().slice(0, 10),
      createdAt,
      updatedAt: createdAt,
      assigneeIds: task.assignees.map((memberIndex) => teamMembers[memberIndex].id),
      labelIds: task.labels.map((labelIndex) => labels[labelIndex].id),
    }
  })

  const comments: TaskComment[] = [
    {
      id: crypto.randomUUID(),
      userId,
      taskId: tasks[1].id,
      body: 'Love the direction here. The drawer should feel fast enough for quick edits.',
      createdAt: addDays(now, -1).toISOString(),
    },
    {
      id: crypto.randomUUID(),
      userId,
      taskId: tasks[2].id,
      body: 'Once drag is stable, we should add subtle drop affordances to empty columns too.',
      createdAt: now.toISOString(),
    },
  ]

  const activity: TaskActivity[] = [
    {
      id: crypto.randomUUID(),
      userId,
      taskId: tasks[2].id,
      body: 'Moved from To Do to In Progress',
      createdAt: addDays(now, -1).toISOString(),
    },
    {
      id: crypto.randomUUID(),
      userId,
      taskId: tasks[3].id,
      body: 'Priority changed from Low to Normal',
      createdAt: addDays(now, -2).toISOString(),
    },
    {
      id: crypto.randomUUID(),
      userId,
      taskId: tasks[4].id,
      body: 'Created task',
      createdAt: addDays(now, -4).toISOString(),
    },
  ]

  return {
    userId,
    tasks,
    teamMembers,
    labels,
    comments,
    activity,
  }
}

function readDemoStore(userId: string): DemoStore {
  ensureDemoStore(userId)
  const raw = window.localStorage.getItem(DEMO_STORE_KEY)

  if (!raw) {
    return createDemoStore(userId)
  }

  return JSON.parse(raw) as DemoStore
}

function writeDemoStore(store: DemoStore) {
  window.localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(store))
}

function cloneBoardData(store: DemoStore): BoardData {
  return JSON.parse(
    JSON.stringify({
      tasks: [...store.tasks].sort((left, right) =>
        right.createdAt.localeCompare(left.createdAt),
      ),
      teamMembers: [...store.teamMembers].sort((left, right) =>
        right.createdAt.localeCompare(left.createdAt),
      ),
      labels: [...store.labels].sort((left, right) =>
        right.createdAt.localeCompare(left.createdAt),
      ),
      comments: [...store.comments].sort((left, right) =>
        left.createdAt.localeCompare(right.createdAt),
      ),
      activity: [...store.activity].sort((left, right) =>
        right.createdAt.localeCompare(left.createdAt),
      ),
    }),
  ) as BoardData
}

function buildActivityEntries(
  userId: string,
  previousTask: Task,
  nextTask: Task,
  createdAt: string,
) {
  const entries: TaskActivity[] = []

  if (previousTask.status !== nextTask.status) {
    entries.push({
      id: crypto.randomUUID(),
      userId,
      taskId: previousTask.id,
      body: `Moved from ${formatStatus(previousTask.status)} to ${formatStatus(nextTask.status)}`,
      createdAt,
    })
  }

  if (previousTask.priority !== nextTask.priority) {
    entries.push({
      id: crypto.randomUUID(),
      userId,
      taskId: previousTask.id,
      body: `Priority changed from ${formatPriority(previousTask.priority)} to ${formatPriority(nextTask.priority)}`,
      createdAt,
    })
  }

  if (previousTask.dueDate !== nextTask.dueDate) {
    entries.push({
      id: crypto.randomUUID(),
      userId,
      taskId: previousTask.id,
      body: nextTask.dueDate
        ? `Due date set to ${formatLongDate(nextTask.dueDate)}`
        : 'Removed due date',
      createdAt,
    })
  }

  if (
    previousTask.title !== nextTask.title ||
    previousTask.description !== nextTask.description
  ) {
    entries.push({
      id: crypto.randomUUID(),
      userId,
      taskId: previousTask.id,
      body: 'Updated task details',
      createdAt,
    })
  }

  if (!compareIdArrays(previousTask.assigneeIds, nextTask.assigneeIds)) {
    entries.push({
      id: crypto.randomUUID(),
      userId,
      taskId: previousTask.id,
      body: 'Updated assignees',
      createdAt,
    })
  }

  if (!compareIdArrays(previousTask.labelIds, nextTask.labelIds)) {
    entries.push({
      id: crypto.randomUUID(),
      userId,
      taskId: previousTask.id,
      body: 'Updated labels',
      createdAt,
    })
  }

  if (entries.length === 0) {
    entries.push({
      id: crypto.randomUUID(),
      userId,
      taskId: previousTask.id,
      body: 'Saved task',
      createdAt,
    })
  }

  return entries
}

async function syncTaskAssignees(
  client: SupabaseClient,
  userId: string,
  taskId: string,
  previousIds: string[],
  nextIds: string[],
) {
  const removedIds = previousIds.filter((id) => !nextIds.includes(id))
  const addedIds = nextIds.filter((id) => !previousIds.includes(id))

  if (removedIds.length > 0) {
    const { error } = await client
      .from('task_assignees')
      .delete()
      .eq('user_id', userId)
      .eq('task_id', taskId)
      .in('member_id', removedIds)

    throwIfError(error)
  }

  if (addedIds.length > 0) {
    const { error } = await client.from('task_assignees').insert(
      addedIds.map((memberId) => ({
        user_id: userId,
        task_id: taskId,
        member_id: memberId,
      })),
    )

    throwIfError(error)
  }
}

async function syncTaskLabels(
  client: SupabaseClient,
  userId: string,
  taskId: string,
  previousIds: string[],
  nextIds: string[],
) {
  const removedIds = previousIds.filter((id) => !nextIds.includes(id))
  const addedIds = nextIds.filter((id) => !previousIds.includes(id))

  if (removedIds.length > 0) {
    const { error } = await client
      .from('task_labels')
      .delete()
      .eq('user_id', userId)
      .eq('task_id', taskId)
      .in('label_id', removedIds)

    throwIfError(error)
  }

  if (addedIds.length > 0) {
    const { error } = await client.from('task_labels').insert(
      addedIds.map((labelId) => ({
        user_id: userId,
        task_id: taskId,
        label_id: labelId,
      })),
    )

    throwIfError(error)
  }
}

async function insertActivity(
  client: SupabaseClient,
  userId: string,
  taskId: string,
  bodies: string[],
  createdAt: string,
) {
  if (bodies.length === 0) {
    return
  }

  const { error } = await client.from('task_activity').insert(
    bodies.map((body) => ({
      user_id: userId,
      task_id: taskId,
      body,
      created_at: createdAt,
    })),
  )

  throwIfError(error)
}

function mapRelations<
  TRow extends Record<string, string>,
  TTaskKey extends keyof TRow,
  TValueKey extends keyof TRow,
>(rows: TRow[], taskKey: TTaskKey, valueKey: TValueKey) {
  const map = new Map<string, string[]>()

  for (const row of rows) {
    const taskId = row[taskKey]
    const value = row[valueKey]
    const existing = map.get(taskId) ?? []
    existing.push(value)
    map.set(taskId, existing)
  }

  return map
}

function throwIfError(error: { message: string } | null) {
  if (error) {
    throw new Error(error.message)
  }
}
