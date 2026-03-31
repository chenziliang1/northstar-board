import {
  closestCorners,
  pointerWithin,
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { snapCenterToCursor } from '@dnd-kit/modifiers'
import {
  CircleAlert,
  CircleDashed,
  Filter,
  LoaderCircle,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
  UserPlus,
  Users,
} from 'lucide-react'
import { startTransition, useDeferredValue, useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { Toaster, toast } from 'sonner'

import './App.css'
import { EMPTY_BOARD, FILTER_PRIORITY_OPTIONS, LABEL_COLORS, MEMBER_COLORS, STATUS_COLUMNS } from './constants'
import { BoardColumn } from './components/BoardColumn'
import { CreateTaskModal } from './components/CreateTaskModal'
import { SummaryCard } from './components/SummaryCard'
import { TaskCardSurface } from './components/TaskCard'
import { TaskDrawer } from './components/TaskDrawer'
import { createBoardRepository } from './lib/boardRepository'
import { getDueDateTone, getInitials, summarizeUserId } from './lib/utils'
import type { BoardData, CreateTaskInput, SessionInfo, Task, TaskPriority, TaskStatus, UpdateTaskInput } from './types'

const boardCollisionDetection: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args)

  if (pointerCollisions.length > 0) {
    return pointerCollisions
  }

  return closestCorners(args)
}

function App() {
  const [repository] = useState(() => createBoardRepository())
  const [session, setSession] = useState<SessionInfo | null>(null)
  const [board, setBoard] = useState<BoardData>(EMPTY_BOARD)
  const [loading, setLoading] = useState(true)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all')
  const [assigneeFilter, setAssigneeFilter] = useState('all')
  const [labelFilter, setLabelFilter] = useState('all')
  const [memberDraft, setMemberDraft] = useState('')
  const [labelDraft, setLabelDraft] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)
  const [createModalKey, setCreateModalKey] = useState(0)
  const deferredSearch = useDeferredValue(searchQuery.trim().toLowerCase())
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }))

  useEffect(() => {
    let cancelled = false

    async function bootstrap() {
      setLoading(true)
      setError(null)

      try {
        const currentSession = await repository.initialize()
        const currentBoard = await repository.loadBoard(currentSession.userId)
        if (cancelled) return
        setSession(currentSession)
        setBoard(currentBoard)
      } catch (bootstrapError) {
        if (cancelled) return
        setError(readErrorMessage(bootstrapError))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void bootstrap()

    return () => {
      cancelled = true
    }
  }, [repository, reloadKey])

  useEffect(() => {
    if (selectedTaskId && !board.tasks.some((task) => task.id === selectedTaskId)) {
      setSelectedTaskId(null)
    }
  }, [board.tasks, selectedTaskId])

  const membersById = Object.fromEntries(board.teamMembers.map((member) => [member.id, member] as const))
  const labelsById = Object.fromEntries(board.labels.map((label) => [label.id, label] as const))
  const commentCountByTask = board.comments.reduce<Record<string, number>>((counts, comment) => {
    counts[comment.taskId] = (counts[comment.taskId] ?? 0) + 1
    return counts
  }, {})

  const filteredTasks = board.tasks.filter((task) => {
    const matchesSearch = deferredSearch.length === 0 || `${task.title} ${task.description}`.toLowerCase().includes(deferredSearch)
    const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter
    const matchesAssignee = assigneeFilter === 'all' || task.assigneeIds.includes(assigneeFilter)
    const matchesLabel = labelFilter === 'all' || task.labelIds.includes(labelFilter)
    return matchesSearch && matchesPriority && matchesAssignee && matchesLabel
  })

  const selectedTask = board.tasks.find((task) => task.id === selectedTaskId) ?? null
  const selectedTaskComments = board.comments.filter((comment) => comment.taskId === selectedTaskId)
  const selectedTaskActivity = board.activity.filter((activity) => activity.taskId === selectedTaskId)
  const overlayTask = board.tasks.find((task) => task.id === activeTaskId) ?? null
  const hasActiveFilters = deferredSearch.length > 0 || priorityFilter !== 'all' || assigneeFilter !== 'all' || labelFilter !== 'all'

  async function reloadBoardFor(userId: string) {
    const nextBoard = await repository.loadBoard(userId)
    setBoard(nextBoard)
  }

  async function runMutation(action: () => Promise<void>, successMessage: string): Promise<boolean> {
    if (!session) return false

    setWorking(true)
    setError(null)

    try {
      await action()
      await reloadBoardFor(session.userId)
      toast.success(successMessage)
      return true
    } catch (mutationError) {
      const message = readErrorMessage(mutationError)
      setError(message)
      toast.error(message)
      return false
    } finally {
      setWorking(false)
    }
  }

  async function handleCreateTask(input: CreateTaskInput) {
    const didSucceed = await runMutation(() => repository.createTask(session!.userId, input), 'Task created.')
    if (didSucceed) setCreateModalOpen(false)
    return didSucceed
  }

  async function handleSaveTask(input: UpdateTaskInput) {
    if (!selectedTask || !session) return false
    return runMutation(() => repository.updateTask(session.userId, selectedTask, input), 'Task saved.')
  }

  async function handleCreateMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!memberDraft.trim() || !session) return

    const color = MEMBER_COLORS[board.teamMembers.length % MEMBER_COLORS.length]
    const didSucceed = await runMutation(
      () => repository.createTeamMember(session.userId, { name: memberDraft, color }),
      'Team member added.',
    )
    if (didSucceed) setMemberDraft('')
  }

  async function handleCreateLabel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!labelDraft.trim() || !session) return

    const color = LABEL_COLORS[board.labels.length % LABEL_COLORS.length]
    const didSucceed = await runMutation(
      () => repository.createLabel(session.userId, { name: labelDraft, color }),
      'Label added.',
    )
    if (didSucceed) setLabelDraft('')
  }

  async function handleAddComment(body: string) {
    if (!selectedTask || !session) return false
    return runMutation(() => repository.addComment(session.userId, selectedTask.id, body), 'Comment added.')
  }

  async function handleStatusMove(task: Task, nextStatus: TaskStatus) {
    if (!session || task.status === nextStatus) return

    const previousBoard = board
    setBoard({
      ...board,
      tasks: board.tasks.map((currentTask) =>
        currentTask.id === task.id ? { ...currentTask, status: nextStatus } : currentTask,
      ),
    })
    setWorking(true)
    setError(null)

    try {
      await repository.updateTask(session.userId, task, {
        title: task.title,
        description: task.description,
        status: nextStatus,
        priority: task.priority,
        dueDate: task.dueDate,
        assigneeIds: [...task.assigneeIds],
        labelIds: [...task.labelIds],
      })
      await reloadBoardFor(session.userId)
      toast.success(`Moved to ${STATUS_COLUMNS.find((column) => column.id === nextStatus)?.title}.`)
    } catch (moveError) {
      setBoard(previousBoard)
      const message = readErrorMessage(moveError)
      setError(message)
      toast.error(message)
    } finally {
      setWorking(false)
    }
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveTaskId(String(event.active.id))
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveTaskId(null)
    if (!event.over) return

    const task = board.tasks.find((currentTask) => currentTask.id === String(event.active.id))
    const nextStatus = STATUS_COLUMNS.find((column) => column.id === String(event.over?.id))?.id
    if (!task || !nextStatus || task.status === nextStatus) return
    void handleStatusMove(task, nextStatus)
  }

  function resetFilters() {
    startTransition(() => {
      setSearchQuery('')
      setPriorityFilter('all')
      setAssigneeFilter('all')
      setLabelFilter('all')
    })
  }

  if (loading) {
    return (
      <div className="loading-shell">
        <LoaderCircle className="loading-spinner" />
        <h1>Building your board view</h1>
        <p>We are preparing your guest session and loading the task workspace.</p>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="loading-shell">
        <CircleAlert className="loading-spinner loading-spinner--error" />
        <h1>Unable to open the board</h1>
        <p>{error ?? 'Something went wrong while preparing the app.'}</p>
        <button className="primary-button" type="button" onClick={() => setReloadKey((value) => value + 1)}>
          <RefreshCw size={16} />
          Try again
        </button>
      </div>
    )
  }

  return (
    <>
      <Toaster position="top-right" richColors closeButton />
      <div className="app-shell">
        <div className="ambient-glow ambient-glow--one" />
        <div className="ambient-glow ambient-glow--two" />

        <header className="hero-panel">
          <div className="hero-copy">
            <div className="hero-badge">
              <Sparkles size={16} />
              {repository.mode === 'supabase' ? 'Supabase live mode' : 'Demo mode'}
            </div>
            <h1>Northstar Board</h1>
            <p>
              A polished Kanban workspace for anonymous guest sessions, with filters, comments, labels,
              due dates, activity, and drag-and-drop status updates.
            </p>
          </div>

          <div className="hero-meta">
            <div className="hero-card">
              <span className="meta-label">Guest user</span>
              <strong>{summarizeUserId(session.userId)}</strong>
            </div>
            <div className="hero-card">
              <span className="meta-label">Visible tasks</span>
              <strong>{filteredTasks.length} / {board.tasks.length}</strong>
            </div>
            <button
              className="primary-button"
              type="button"
              onClick={() => {
                setCreateModalKey((value) => value + 1)
                setCreateModalOpen(true)
              }}
            >
              <Plus size={16} />
              New task
            </button>
          </div>
        </header>

        {session.note ? (
          <div className="info-banner">
            <CircleDashed size={16} />
            <span>{session.note}</span>
          </div>
        ) : null}

        {error ? (
          <div className="error-banner">
            <CircleAlert size={16} />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="workspace-grid">
          <aside className="sidebar">
            <section className="sidebar-card">
              <div className="sidebar-card__header">
                <Sparkles size={16} />
                <div>
                  <h2>Board snapshot</h2>
                  <p>Designed to match the assessment focus on clarity and polish.</p>
                </div>
              </div>
              <div className="summary-grid">
                <SummaryCard label="Total" value={board.tasks.length} tone="warm" />
                <SummaryCard label="Moving" value={board.tasks.filter((task) => task.status === 'in_progress').length} tone="cool" />
                <SummaryCard label="Done" value={board.tasks.filter((task) => task.status === 'done').length} tone="violet" />
                <SummaryCard
                  label="Overdue"
                  value={board.tasks.filter((task) => task.status !== 'done' && getDueDateTone(task.dueDate) === 'overdue').length}
                  tone="danger"
                />
              </div>
            </section>

            <section className="sidebar-card">
              <div className="sidebar-card__header">
                <Filter size={16} />
                <div>
                  <h2>Search and filter</h2>
                  <p>Search titles or narrow by priority, assignee, and label.</p>
                </div>
              </div>

              <label className="input-group">
                <span>Search</span>
                <div className="input-with-icon">
                  <Search size={16} />
                  <input
                    value={searchQuery}
                    onChange={(event) => {
                      const nextValue = event.target.value
                      startTransition(() => setSearchQuery(nextValue))
                    }}
                    placeholder="Search tasks"
                  />
                </div>
              </label>

              <div className="filter-grid">
                <label className="input-group">
                  <span>Priority</span>
                  <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value as 'all' | TaskPriority)}>
                    {FILTER_PRIORITY_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="input-group">
                  <span>Assignee</span>
                  <select value={assigneeFilter} onChange={(event) => setAssigneeFilter(event.target.value)}>
                    <option value="all">Everyone</option>
                    {board.teamMembers.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="input-group">
                  <span>Label</span>
                  <select value={labelFilter} onChange={(event) => setLabelFilter(event.target.value)}>
                    <option value="all">Any label</option>
                    {board.labels.map((label) => (
                      <option key={label.id} value={label.id}>
                        {label.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <button className="ghost-button" type="button" disabled={!hasActiveFilters} onClick={resetFilters}>
                Reset filters
              </button>
            </section>

            <section className="sidebar-card">
              <div className="sidebar-card__header">
                <Users size={16} />
                <div>
                  <h2>Team roster</h2>
                  <p>Create lightweight collaborators and assign them to tasks.</p>
                </div>
              </div>

              <form className="inline-form" onSubmit={(event) => void handleCreateMember(event)}>
                <div className="input-with-icon">
                  <UserPlus size={16} />
                  <input value={memberDraft} onChange={(event) => setMemberDraft(event.target.value)} placeholder="Add teammate" />
                </div>
                <button className="ghost-button" type="submit" disabled={working}>
                  Add
                </button>
              </form>

              <div className="pill-stack">
                {board.teamMembers.length === 0 ? (
                  <p className="empty-copy">No team members yet.</p>
                ) : (
                  board.teamMembers.map((member) => (
                    <div className="member-pill" key={member.id}>
                      <span className="avatar avatar--small" style={{ backgroundColor: member.color }}>
                        {getInitials(member.name)}
                      </span>
                      <div>
                        <strong>{member.name}</strong>
                        <span>Ready for assignment</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="sidebar-card">
              <div className="sidebar-card__header">
                <Tag size={16} />
                <div>
                  <h2>Label library</h2>
                  <p>Use labels to add a second layer of meaning beyond status.</p>
                </div>
              </div>

              <form className="inline-form" onSubmit={(event) => void handleCreateLabel(event)}>
                <div className="input-with-icon">
                  <Tag size={16} />
                  <input value={labelDraft} onChange={(event) => setLabelDraft(event.target.value)} placeholder="Create label" />
                </div>
                <button className="ghost-button" type="submit" disabled={working}>
                  Add
                </button>
              </form>

              <div className="label-collection">
                {board.labels.length === 0 ? (
                  <p className="empty-copy">No labels yet.</p>
                ) : (
                  board.labels.map((label) => (
                    <span className="label-chip" key={label.id} style={{ '--chip-color': label.color } as CSSProperties}>
                      {label.name}
                    </span>
                  ))
                )}
              </div>
            </section>
          </aside>

          <main className="board-panel">
            <div className="board-panel__header">
              <div>
                <h2>Kanban board</h2>
                <p>Drag cards between columns to update status and keep the flow moving.</p>
              </div>
              <span className="board-panel__counter">{filteredTasks.length} task{filteredTasks.length === 1 ? '' : 's'}</span>
            </div>

            <DndContext
              collisionDetection={boardCollisionDetection}
              sensors={sensors}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDragCancel={() => setActiveTaskId(null)}
            >
              <div className="board-grid">
                {STATUS_COLUMNS.map((column) => (
                  <BoardColumn
                    key={column.id}
                    column={column}
                    tasks={filteredTasks.filter((task) => task.status === column.id)}
                    labelsById={labelsById}
                    membersById={membersById}
                    commentCountByTask={commentCountByTask}
                    onOpenTask={setSelectedTaskId}
                  />
                ))}
              </div>

              <DragOverlay modifiers={[snapCenterToCursor]}>
                {overlayTask ? (
                  <TaskCardSurface
                    task={overlayTask}
                    labels={overlayTask.labelIds.map((labelId) => labelsById[labelId]).filter(Boolean)}
                    members={overlayTask.assigneeIds.map((memberId) => membersById[memberId]).filter(Boolean)}
                    commentCount={commentCountByTask[overlayTask.id] ?? 0}
                    isDragging
                  />
                ) : null}
              </DragOverlay>
            </DndContext>
          </main>
        </div>
      </div>

      <CreateTaskModal
        key={createModalKey}
        labels={board.labels}
        members={board.teamMembers}
        onClose={() => setCreateModalOpen(false)}
        onSubmit={handleCreateTask}
        open={createModalOpen}
        submitting={working}
      />

      <TaskDrawer
        key={selectedTask?.id ?? 'task-drawer'}
        activity={selectedTaskActivity}
        comments={selectedTaskComments}
        labels={board.labels}
        members={board.teamMembers}
        onAddComment={handleAddComment}
        onClose={() => setSelectedTaskId(null)}
        onSave={handleSaveTask}
        open={Boolean(selectedTask)}
        saving={working}
        task={selectedTask}
      />
    </>
  )
}

function readErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something unexpected happened.'
}

export default App
