'use client'

import { Badge } from '@/components/ui/badge'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import type { ReputationScore } from '@/lib/types'

type ReputationBadgeProps = {
  score: ReputationScore
}

function getScoreColor(totalScore: number): string {
  if (totalScore >= 70) return 'text-green-600 border-green-300 bg-green-50 dark:bg-green-950'
  if (totalScore >= 40) return 'text-blue-600 border-blue-300 bg-blue-50 dark:bg-blue-950'
  return 'text-muted-foreground border-border'
}

export function ReputationBadge({ score }: ReputationBadgeProps) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge variant="outline" className={`text-xs ${getScoreColor(score.totalScore)}`}>
            Rep: {Math.round(score.totalScore)}
          </Badge>
        </TooltipTrigger>
        <TooltipContent className="text-xs space-y-1">
          <p className="font-medium">Reputation Breakdown</p>
          <p>Contributions: {score.contributions} answers</p>
          <p>Helpful Votes: {score.helpfulVotes}</p>
          <p>Graph Centrality: {Math.round(score.graphCentrality)}</p>
          <p>Freshness: {Math.round(score.freshnessScore)}</p>
          <p>Pending: {score.pendingQuestions} questions</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
