'use client'

import { Badge } from '@/components/ui/badge'
import type { QuestionStatus } from '@/lib/types'

const statusConfig: Record<
  QuestionStatus,
  { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
  pending: { label: 'Pending', variant: 'secondary' },
  sent: { label: 'Sent', variant: 'default' },
  declined: { label: 'Declined', variant: 'destructive' },
  answered: { label: 'Answered', variant: 'outline' },
  expired: { label: 'Expired', variant: 'destructive' },
}

type ChannelStatusBadgeProps = {
  status: QuestionStatus
}

export function ChannelStatusBadge({ status }: ChannelStatusBadgeProps) {
  const config = statusConfig[status]
  return (
    <Badge variant={config.variant} className="text-xs">
      {config.label}
    </Badge>
  )
}
