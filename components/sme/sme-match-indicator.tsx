'use client'

import { Progress } from '@/components/ui/progress'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

type SMEMatchIndicatorProps = {
  score: number
  reasoning: string
}

export function SMEMatchIndicator({ score, reasoning }: SMEMatchIndicatorProps) {
  const colorClass =
    score >= 70
      ? 'text-green-600 dark:text-green-400'
      : score >= 40
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-red-600 dark:text-red-400'

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex items-center gap-2">
            <Progress value={score} className="h-2 w-16" />
            <span className={cn('text-xs font-medium', colorClass)}>
              {score}%
            </span>
          </div>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-xs">
          <p className="text-xs">{reasoning}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
