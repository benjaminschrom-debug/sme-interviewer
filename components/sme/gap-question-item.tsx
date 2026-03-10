'use client'

import { Route } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ChannelStatusBadge } from './channel-status-badge'
import type { ClarificationQuestion, SME } from '@/lib/types'

type GapQuestionItemProps = {
  gapText: string
  question?: ClarificationQuestion
  assignedSME?: SME
  onRoute?: () => void
}

export function GapQuestionItem({
  gapText,
  question,
  assignedSME,
  onRoute,
}: GapQuestionItemProps) {
  return (
    <li className="flex items-start gap-2 rounded-md border border-transparent p-2 hover:border-border hover:bg-muted/30 transition-colors">
      <span className="mt-0.5 text-orange-600 dark:text-orange-400">&#8226;</span>
      <div className="flex-1 space-y-1">
        <span className="text-sm">{gapText}</span>
        {question && (
          <div className="flex items-center gap-2">
            <ChannelStatusBadge status={question.status} />
            {assignedSME && (
              <span className="text-xs text-muted-foreground">
                {assignedSME.name}
              </span>
            )}
          </div>
        )}
      </div>
      <div className="flex gap-1 shrink-0">
        {(!question || question.status === 'pending' || question.status === 'declined') && onRoute && (
          <Button
            variant="outline"
            size="sm"
            className="h-7 gap-1.5 text-xs border-primary/40 text-primary hover:bg-primary/10"
            onClick={onRoute}
          >
            <Route className="h-3.5 w-3.5" />
            Route to SME
          </Button>
        )}
      </div>
    </li>
  )
}
