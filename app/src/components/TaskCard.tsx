import { useDraggable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { CalendarClock, MessageSquareText } from 'lucide-react'
import { type CSSProperties } from 'react'

import { cn, formatPriority, getDueDateMessage, getDueDateTone, getInitials } from '../lib/utils'
import type { Label, Task, TeamMember } from '../types'

interface TaskCardCommonProps {
  task: Task
  labels: Label[]
  members: TeamMember[]
  commentCount: number
  isDragging?: boolean
}

export function DraggableTaskCard({
  task,
  labels,
  members,
  commentCount,
  onOpen,
}: TaskCardCommonProps & { onOpen: () => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
  })

  return (
    <button
      ref={setNodeRef}
      className={cn('task-card-button', isDragging && 'task-card-button--dragging')}
      onClick={onOpen}
      style={{ transform: CSS.Translate.toString(transform) }}
      type="button"
      {...listeners}
      {...attributes}
    >
      <TaskCardSurface
        commentCount={commentCount}
        labels={labels}
        members={members}
        task={task}
      />
    </button>
  )
}

export function TaskCardSurface({
  task,
  labels,
  members,
  commentCount,
  isDragging = false,
}: TaskCardCommonProps) {
  const dueTone = getDueDateTone(task.dueDate)

  return (
    <article className={cn('task-card', isDragging && 'task-card--dragging')}>
      <div className="task-card__meta">
        <span className={cn('priority-pill', `priority-pill--${task.priority}`)}>
          {formatPriority(task.priority)}
        </span>
        <span className={cn('due-pill', `due-pill--${dueTone}`)}>
          <CalendarClock size={14} />
          {getDueDateMessage(task.dueDate)}
        </span>
      </div>

      <div className="task-card__copy">
        <h3>{task.title}</h3>
        <p>{task.description || 'No additional description yet.'}</p>
      </div>

      {labels.length > 0 ? (
        <div className="task-card__labels">
          {labels.map((label) => (
            <span
              className="label-chip"
              key={label.id}
              style={{ '--chip-color': label.color } as CSSProperties}
            >
              {label.name}
            </span>
          ))}
        </div>
      ) : null}

      <footer className="task-card__footer">
        <div className="avatar-row">
          {members.length === 0 ? (
            <span className="empty-inline">Unassigned</span>
          ) : (
            members.map((member) => (
              <span
                className="avatar avatar--stacked"
                key={member.id}
                style={{ backgroundColor: member.color }}
                title={member.name}
              >
                {getInitials(member.name)}
              </span>
            ))
          )}
        </div>

        <span className="comment-count">
          <MessageSquareText size={14} />
          {commentCount}
        </span>
      </footer>
    </article>
  )
}
