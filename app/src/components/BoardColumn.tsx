import { useDroppable } from '@dnd-kit/core'
import { type CSSProperties } from 'react'

import { cn } from '../lib/utils'
import type { Label, StatusColumn, Task, TeamMember } from '../types'
import { DraggableTaskCard } from './TaskCard'

interface BoardColumnProps {
  column: StatusColumn
  tasks: Task[]
  labelsById: Record<string, Label>
  membersById: Record<string, TeamMember>
  commentCountByTask: Record<string, number>
  onOpenTask: (taskId: string) => void
}

export function BoardColumn({
  column,
  tasks,
  labelsById,
  membersById,
  commentCountByTask,
  onOpenTask,
}: BoardColumnProps) {
  const { isOver, setNodeRef } = useDroppable({
    id: column.id,
  })

  return (
    <section
      ref={setNodeRef}
      className={cn('board-column', isOver && 'board-column--over')}
      style={
        {
          '--column-accent': column.accent,
          '--column-chip': column.chip,
        } as CSSProperties
      }
    >
      <header className="board-column__header">
        <div>
          <span className="board-column__eyebrow">{column.title}</span>
          <p>{column.description}</p>
        </div>
        <strong>{tasks.length}</strong>
      </header>

      <div className="board-column__body">
        {tasks.length === 0 ? (
          <div className="column-empty">
            <span>Drop a task here</span>
            <p>Cards moved into this lane will update as soon as they land.</p>
          </div>
        ) : (
          tasks.map((task) => (
            <DraggableTaskCard
              key={task.id}
              commentCount={commentCountByTask[task.id] ?? 0}
              labels={task.labelIds.map((labelId) => labelsById[labelId]).filter(Boolean)}
              members={task.assigneeIds
                .map((memberId) => membersById[memberId])
                .filter(Boolean)}
              onOpen={() => onOpenTask(task.id)}
              task={task}
            />
          ))
        )}
      </div>
    </section>
  )
}
