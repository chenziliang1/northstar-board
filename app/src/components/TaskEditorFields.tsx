import { PRIORITY_OPTIONS, STATUS_COLUMNS } from '../constants'
import { cn, getInitials } from '../lib/utils'
import type { Label, TaskPriority, TaskStatus, TeamMember, UpdateTaskInput } from '../types'

interface TaskEditorFieldsProps {
  draft: UpdateTaskInput
  labels: Label[]
  members: TeamMember[]
  dueDateError?: string | null
  onChange: (nextDraft: UpdateTaskInput) => void
}

export function TaskEditorFields({
  draft,
  labels,
  members,
  dueDateError,
  onChange,
}: TaskEditorFieldsProps) {
  function updateDraft<TKey extends keyof UpdateTaskInput>(
    key: TKey,
    value: UpdateTaskInput[TKey],
  ) {
    onChange({
      ...draft,
      [key]: value,
    })
  }

  return (
    <div className="editor-fields">
      <label className="input-group">
        <span>Title</span>
        <input
          placeholder="What needs to happen?"
          value={draft.title}
          onChange={(event) => updateDraft('title', event.target.value)}
        />
      </label>

      <label className="input-group">
        <span>Description</span>
        <textarea
          placeholder="Add context, acceptance criteria, or notes."
          rows={4}
          value={draft.description}
          onChange={(event) => updateDraft('description', event.target.value)}
        />
      </label>

      <div className="filter-grid">
        <label className="input-group">
          <span>Status</span>
          <select
            value={draft.status}
            onChange={(event) => updateDraft('status', event.target.value as TaskStatus)}
          >
            {STATUS_COLUMNS.map((column) => (
              <option key={column.id} value={column.id}>
                {column.title}
              </option>
            ))}
          </select>
        </label>

        <label className="input-group">
          <span>Priority</span>
          <select
            value={draft.priority}
            onChange={(event) =>
              updateDraft('priority', event.target.value as TaskPriority)
            }
          >
            {PRIORITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="input-group">
          <span>Due date</span>
          <input
            aria-invalid={Boolean(dueDateError)}
            type="date"
            value={draft.dueDate ?? ''}
            onChange={(event) => updateDraft('dueDate', event.target.value || null)}
          />
          {dueDateError ? <small className="field-error">{dueDateError}</small> : null}
        </label>
      </div>

      <div className="selection-block">
        <span className="selection-block__label">Assignees</span>
        {members.length === 0 ? (
          <p className="empty-copy">Add teammates from the sidebar to start assigning tasks.</p>
        ) : (
          <div className="toggle-grid">
            {members.map((member) => {
              const active = draft.assigneeIds.includes(member.id)

              return (
                <button
                  className={cn('toggle-pill', active && 'toggle-pill--active')}
                  key={member.id}
                  onClick={() =>
                    updateDraft(
                      'assigneeIds',
                      toggleListItem(draft.assigneeIds, member.id),
                    )
                  }
                  type="button"
                >
                  <span className="avatar avatar--small" style={{ backgroundColor: member.color }}>
                    {getInitials(member.name)}
                  </span>
                  {member.name}
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className="selection-block">
        <span className="selection-block__label">Labels</span>
        {labels.length === 0 ? (
          <p className="empty-copy">Create labels in the sidebar to organize task types.</p>
        ) : (
          <div className="toggle-grid">
            {labels.map((label) => {
              const active = draft.labelIds.includes(label.id)

              return (
                <button
                  className={cn('toggle-pill', active && 'toggle-pill--active')}
                  key={label.id}
                  onClick={() =>
                    updateDraft('labelIds', toggleListItem(draft.labelIds, label.id))
                  }
                  type="button"
                >
                  <span className="toggle-pill__dot" style={{ backgroundColor: label.color }} />
                  {label.name}
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

function toggleListItem(values: string[], value: string) {
  return values.includes(value)
    ? values.filter((entry) => entry !== value)
    : [...values, value]
}
