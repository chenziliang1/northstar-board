import { X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'

import {
  compareIdArrays,
  formatLongDate,
  formatRelativeTime,
  getBoardDateValidationMessage,
} from '../lib/utils'
import type { BoardData, Label, Task, TeamMember, UpdateTaskInput } from '../types'
import { TaskEditorFields } from './TaskEditorFields'

interface TaskDrawerProps {
  open: boolean
  saving: boolean
  task: Task | null
  comments: BoardData['comments']
  activity: BoardData['activity']
  members: TeamMember[]
  labels: Label[]
  onClose: () => void
  onSave: (input: UpdateTaskInput) => Promise<boolean>
  onAddComment: (body: string) => Promise<boolean>
}

export function TaskDrawer({
  open,
  saving,
  task,
  comments,
  activity,
  members,
  labels,
  onClose,
  onSave,
  onAddComment,
}: TaskDrawerProps) {
  const [draft, setDraft] = useState<UpdateTaskInput>(() =>
    task
      ? {
          title: task.title,
          description: task.description,
          status: task.status,
          priority: task.priority,
          dueDate: task.dueDate,
          assigneeIds: [...task.assigneeIds],
          labelIds: [...task.labelIds],
        }
      : createBlankTaskDraft(),
  )
  const [commentDraft, setCommentDraft] = useState('')

  if (!open || !task) {
    return null
  }

  const dueDateError = getBoardDateValidationMessage(draft.dueDate)

  const isDirty =
    draft.title !== task.title ||
    draft.description !== task.description ||
    draft.status !== task.status ||
    draft.priority !== task.priority ||
    draft.dueDate !== task.dueDate ||
    !compareIdArrays(draft.assigneeIds, task.assigneeIds) ||
    !compareIdArrays(draft.labelIds, task.labelIds)

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!draft.title.trim()) {
      toast.error('A task title is required.')
      return
    }

    if (dueDateError) {
      toast.error(dueDateError)
      return
    }

    await onSave(draft)
  }

  async function handleCommentSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!commentDraft.trim()) {
      toast.error('Write a comment before sending it.')
      return
    }

    const didSucceed = await onAddComment(commentDraft)

    if (didSucceed) {
      setCommentDraft('')
    }
  }

  return (
    <div className="sheet-layer" role="presentation">
      <div className="sheet-backdrop" onClick={onClose} />

      <aside aria-modal="true" className="sheet" role="dialog">
        <header className="sheet__header">
          <div>
            <h2>{task.title}</h2>
            <p>
              Created {formatRelativeTime(task.createdAt)} · Due {formatLongDate(task.dueDate)}
            </p>
          </div>
          <button className="icon-button" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </header>

        <div className="sheet__body">
          <form className="sheet-section" onSubmit={(event) => void handleSave(event)}>
            <div className="sheet-section__heading">
              <h3>Task details</h3>
              <p>Edit the work without losing context.</p>
            </div>

            <TaskEditorFields
              draft={draft}
              dueDateError={dueDateError}
              labels={labels}
              members={members}
              onChange={setDraft}
            />

            <footer className="sheet__footer">
              <button className="ghost-button" onClick={onClose} type="button">
                Close
              </button>
              <button className="primary-button" disabled={!isDirty || saving} type="submit">
                Save changes
              </button>
            </footer>
          </form>

          <section className="sheet-section">
            <div className="sheet-section__heading">
              <h3>Comments</h3>
              <p>Keep feedback close to the work.</p>
            </div>

            <div className="comment-thread">
              {comments.length === 0 ? (
                <p className="empty-copy">No comments yet. Add the first note below.</p>
              ) : (
                comments.map((comment) => (
                  <article className="comment-card" key={comment.id}>
                    <div className="comment-card__header">
                      <strong>Guest note</strong>
                      <span>{formatRelativeTime(comment.createdAt)}</span>
                    </div>
                    <p>{comment.body}</p>
                  </article>
                ))
              )}
            </div>

            <form className="comment-form" onSubmit={(event) => void handleCommentSubmit(event)}>
              <textarea
                placeholder="Add a quick update or review note."
                rows={3}
                value={commentDraft}
                onChange={(event) => setCommentDraft(event.target.value)}
              />
              <button className="ghost-button" disabled={saving} type="submit">
                Add comment
              </button>
            </form>
          </section>

          <section className="sheet-section">
            <div className="sheet-section__heading">
              <h3>Activity log</h3>
              <p>A lightweight timeline of what changed.</p>
            </div>

            <div className="activity-list">
              {activity.length === 0 ? (
                <p className="empty-copy">No activity has been recorded for this task yet.</p>
              ) : (
                activity.map((entry) => (
                  <article className="activity-item" key={entry.id}>
                    <div className="activity-item__dot" />
                    <div>
                      <strong>{entry.body}</strong>
                      <span>{formatRelativeTime(entry.createdAt)}</span>
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
        </div>
      </aside>
    </div>
  )
}

function createBlankTaskDraft(): UpdateTaskInput {
  return {
    title: '',
    description: '',
    status: 'todo',
    priority: 'normal',
    dueDate: null,
    assigneeIds: [],
    labelIds: [],
  }
}
