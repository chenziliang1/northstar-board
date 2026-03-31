import { cn } from '../lib/utils'

interface SummaryCardProps {
  label: string
  value: number
  tone: 'warm' | 'cool' | 'violet' | 'danger'
}

export function SummaryCard({ label, value, tone }: SummaryCardProps) {
  return (
    <article className={cn('summary-card', `summary-card--${tone}`)}>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  )
}
