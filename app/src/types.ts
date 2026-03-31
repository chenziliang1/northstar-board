export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done'

export type TaskPriority = 'low' | 'normal' | 'high'

export interface Task {
  id: string
  userId: string
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  dueDate: string | null
  createdAt: string
  updatedAt: string
  assigneeIds: string[]
  labelIds: string[]
}

export interface TeamMember {
  id: string
  userId: string
  name: string
  color: string
  createdAt: string
}

export interface Label {
  id: string
  userId: string
  name: string
  color: string
  createdAt: string
}

export interface TaskComment {
  id: string
  userId: string
  taskId: string
  body: string
  createdAt: string
}

export interface TaskActivity {
  id: string
  userId: string
  taskId: string
  body: string
  createdAt: string
}

export interface BoardData {
  tasks: Task[]
  teamMembers: TeamMember[]
  labels: Label[]
  comments: TaskComment[]
  activity: TaskActivity[]
}

export interface SessionInfo {
  userId: string
  mode: 'demo' | 'supabase'
  note?: string
}

export interface CreateTaskInput {
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  dueDate: string | null
  assigneeIds: string[]
  labelIds: string[]
}

export type UpdateTaskInput = CreateTaskInput

export interface CreateMemberInput {
  name: string
  color: string
}

export interface CreateLabelInput {
  name: string
  color: string
}

export interface BoardRepository {
  mode: 'demo' | 'supabase'
  initialize(): Promise<SessionInfo>
  loadBoard(userId: string): Promise<BoardData>
  createTask(userId: string, input: CreateTaskInput): Promise<void>
  updateTask(
    userId: string,
    previousTask: Task,
    input: UpdateTaskInput,
  ): Promise<void>
  createTeamMember(userId: string, input: CreateMemberInput): Promise<void>
  createLabel(userId: string, input: CreateLabelInput): Promise<void>
  addComment(userId: string, taskId: string, body: string): Promise<void>
}

export interface StatusColumn {
  id: TaskStatus
  title: string
  description: string
  accent: string
  chip: string
}
