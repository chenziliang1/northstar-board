import type { StatusColumn, TaskPriority, TaskStatus } from './types'

export const EMPTY_BOARD = {
  tasks: [],
  teamMembers: [],
  labels: [],
  comments: [],
  activity: [],
}

export const STATUS_COLUMNS: StatusColumn[] = [
  {
    id: 'todo',
    title: 'To Do',
    description: 'Ideas to scope and kick off.',
    accent: '#f97316',
    chip: '#fff1e8',
  },
  {
    id: 'in_progress',
    title: 'In Progress',
    description: 'Tasks currently moving.',
    accent: '#0f766e',
    chip: '#e6fffb',
  },
  {
    id: 'in_review',
    title: 'In Review',
    description: 'Needs eyes before ship.',
    accent: '#2563eb',
    chip: '#eaf2ff',
  },
  {
    id: 'done',
    title: 'Done',
    description: 'Wrapped and ready to celebrate.',
    accent: '#7c3aed',
    chip: '#f2eafe',
  },
]

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
}

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Low',
  normal: 'Normal',
  high: 'High',
}

export const PRIORITY_OPTIONS: Array<{ value: TaskPriority; label: string }> = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
]

export const FILTER_PRIORITY_OPTIONS = [
  { value: 'all', label: 'All priorities' },
  ...PRIORITY_OPTIONS,
] as const

export const MEMBER_COLORS = [
  '#0f766e',
  '#2563eb',
  '#d97706',
  '#dc2626',
  '#7c3aed',
  '#0891b2',
]

export const LABEL_COLORS = [
  '#ec4899',
  '#14b8a6',
  '#f97316',
  '#3b82f6',
  '#8b5cf6',
  '#22c55e',
]

export const DEMO_MEMBER_TEMPLATES = [
  { name: 'Maya', color: '#0f766e' },
  { name: 'Jonah', color: '#2563eb' },
  { name: 'Nina', color: '#d97706' },
]

export const DEMO_LABEL_TEMPLATES = [
  { name: 'Gameplay', color: '#ec4899' },
  { name: 'Backend', color: '#14b8a6' },
  { name: 'Design', color: '#3b82f6' },
  { name: 'Bug', color: '#f97316' },
]

export const DEMO_TASK_TEMPLATES = [
  {
    title: 'Tune onboarding flow for guest accounts',
    description:
      'Make the first-run state feel intentional, with clear empty states and a polished first-task experience.',
    status: 'todo',
    priority: 'high',
    dueInDays: 1,
    assignees: [0],
    labels: [2],
  },
  {
    title: 'Add task detail drawer comments',
    description:
      'Support lightweight feedback threads directly inside the task detail panel with timestamps.',
    status: 'in_progress',
    priority: 'normal',
    dueInDays: 2,
    assignees: [1],
    labels: [1, 3],
  },
  {
    title: 'Ship Kanban drag interactions',
    description:
      'Users should be able to move cards between each status column with responsive hover states.',
    status: 'in_progress',
    priority: 'high',
    dueInDays: 0,
    assignees: [0, 1],
    labels: [0, 1],
  },
  {
    title: 'Audit responsive board layout',
    description:
      'Check mobile spacing, column width, and horizontal scroll so the board still feels premium on smaller screens.',
    status: 'in_review',
    priority: 'normal',
    dueInDays: 3,
    assignees: [2],
    labels: [2],
  },
  {
    title: 'Prepare final assessment handoff',
    description:
      'Document the schema, setup steps, tradeoffs, and live deployment checklist for the submission PDF.',
    status: 'done',
    priority: 'low',
    dueInDays: -1,
    assignees: [1],
    labels: [1],
  },
] as const
