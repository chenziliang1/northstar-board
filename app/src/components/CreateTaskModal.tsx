import { Plus, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'

import { getBoardDateValidationMessage } from '../lib/utils'
import { TaskEditorFields } from './TaskEditorFields'
import type { CreateTaskInput, Label, TeamMember, UpdateTaskInput } from '../types'

interface CreateTaskModalProps {
  open: boolean
  submitting: boolean
  members: TeamMember[]
  labels: Label[]
  onClose: () => void
  onSubmit: (input: CreateTaskInput) => Promise<boolean>
}

export function CreateTaskModal({
  open,
  submitting,
  members,
  labels,
  onClose,
  onSubmit,
}: CreateTaskModalProps) {
  const [draft, setDraft] = useState<UpdateTaskInput>(createBlankTaskDraft())
  const dueDateError = getBoardDateValidationMessage(draft.dueDate)

  if (!open) {
    return null
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!draft.title.trim()) {
      toast.error('Please add a task title first.')
      return
    }

    if (dueDateError) {
      toast.error(dueDateError)
      return
    }

    const didSucceed = await onSubmit(draft)

    if (didSucceed) {
      setDraft(createBlankTaskDraft())
    }
  }

  return (
    <div className="modal-layer" role="presentation">
      <div className="modal-backdrop" onClick={onClose} />

      <section aria-modal="true" className="modal-card" role="dialog">
        <header className="modal-card__header">
          <div>
            <h2>Create a task</h2>
            <p>Capture the work, assign the right people, and send it into the board.</p>
          </div>
          <button className="icon-button" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </header>

        <form className="modal-card__body" onSubmit={(event) => void handleSubmit(event)}>
          <TaskEditorFields
            draft={draft}
            dueDateError={dueDateError}
            labels={labels}
            members={members}
            onChange={setDraft}
          />

          <footer className="modal-card__footer">
            <button className="ghost-button" onClick={onClose} type="button">
              Cancel
            </button>
            <button className="primary-button" disabled={submitting} type="submit">
              <Plus size={16} />
              Create task
            </button>
          </footer>
        </form>
      </section>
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
