import { cn } from '@/lib/utils'

interface Props {
  children: React.ReactNode
  variant?: 'default' | 'accent' | 'muted'
  className?: string
}

export default function Badge({ children, variant = 'default', className }: Props) {
  const variants = {
    default: 'border border-border text-secondary',
    accent: 'border border-accent text-accent',
    muted: 'bg-border/40 text-secondary',
  }
  return (
    <span className={cn('inline-block text-xs px-2 py-0.5', variants[variant], className)}>
      {children}
    </span>
  )
}
