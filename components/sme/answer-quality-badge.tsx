'use client'

import { Badge } from '@/components/ui/badge'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import type { AnswerQuality } from '@/lib/types'

const qualityConfig: Record<
  AnswerQuality,
  { label: string; className: string }
> = {
  'very-detailed': {
    label: 'Very Detailed',
    className: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  },
  detailed: {
    label: 'Detailed',
    className: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  },
  'needs-clarification': {
    label: 'Needs Clarification',
    className: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200',
  },
}

type AnswerQualityBadgeProps = {
  quality: AnswerQuality
  reasoning?: string
  onReEvaluate?: () => void
}

export function AnswerQualityBadge({
  quality,
  reasoning,
  onReEvaluate,
}: AnswerQualityBadgeProps) {
  const config = qualityConfig[quality]

  const badge = (
    <Badge
      className={`cursor-default text-xs ${config.className}`}
      onClick={onReEvaluate}
    >
      {config.label}
    </Badge>
  )

  if (reasoning) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>{badge}</TooltipTrigger>
          <TooltipContent side="bottom" className="max-w-xs">
            <p className="text-xs">{reasoning}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  return badge
}
