import { type ClassValue, clsx } from 'clsx'
import {
  differenceInCalendarDays,
  format,
  formatDistanceToNowStrict,
  isValid,
  parse,
  parseISO,
} from 'date-fns'

import { PRIORITY_LABELS, STATUS_LABELS } from '../constants'
import type { TaskPriority, TaskStatus } from '../types'

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

export function formatStatus(status: TaskStatus) {
  return STATUS_LABELS[status]
}

export function formatPriority(priority: TaskPriority) {
  return PRIORITY_LABELS[priority]
}

export function formatShortDate(date: string | null) {
  const parsedDate = parseBoardDate(date)

  if (!parsedDate) {
    return 'No due date'
  }

  return format(parsedDate, 'MMM d')
}

export function formatLongDate(date: string | null) {
  const parsedDate = parseBoardDate(date)

  if (!parsedDate) {
    return 'No due date'
  }

  return format(parsedDate, 'MMM d, yyyy')
}

export function formatRelativeTime(date: string) {
  return formatDistanceToNowStrict(parseISO(date), { addSuffix: true })
}

export function getDueDateTone(date: string | null) {
  const parsedDate = parseBoardDate(date)

  if (!parsedDate) {
    return 'none'
  }

  const days = differenceInCalendarDays(parsedDate, new Date())

  if (days < 0) {
    return 'overdue'
  }

  if (days <= 2) {
    return 'soon'
  }

  return 'normal'
}

export function getDueDateMessage(date: string | null) {
  const parsedDate = parseBoardDate(date)

  if (!parsedDate) {
    return 'No due date'
  }

  const days = differenceInCalendarDays(parsedDate, new Date())

  if (days < 0) {
    return `Overdue by ${Math.abs(days)}d`
  }

  if (days === 0) {
    return 'Due today'
  }

  if (days === 1) {
    return 'Due tomorrow'
  }

  return `Due in ${days}d`
}

export function getInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function compareIdArrays(left: string[], right: string[]) {
  if (left.length !== right.length) {
    return false
  }

  const normalizedLeft = [...left].sort()
  const normalizedRight = [...right].sort()

  return normalizedLeft.every((value, index) => value === normalizedRight[index])
}

export function summarizeUserId(userId: string) {
  return userId.slice(0, 8)
}

export function normalizeBoardDate(value: string | null) {
  const parsedDate = parseBoardDate(value)

  if (!parsedDate) {
    return null
  }

  return format(parsedDate, 'yyyy-MM-dd')
}

export function getBoardDateValidationMessage(value: string | null) {
  if (!value || !value.trim()) {
    return null
  }

  return parseBoardDate(value)
    ? null
    : 'Please enter a valid due date in YYYY-MM-DD format.'
}

function parseBoardDate(value: string | null) {
  if (!value) {
    return null
  }

  const trimmedValue = value.trim()

  if (!trimmedValue) {
    return null
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmedValue)) {
    const parsedDate = parse(trimmedValue, 'yyyy-MM-dd', new Date())

    if (!isValid(parsedDate)) {
      return null
    }

    return format(parsedDate, 'yyyy-MM-dd') === trimmedValue ? parsedDate : null
  }

  const isoDate = parseISO(trimmedValue)
  return isValid(isoDate) ? isoDate : null
}
