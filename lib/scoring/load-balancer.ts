import type { SMEMatchScore, ClarificationQuestion } from '@/lib/types'

const DEFAULT_THRESHOLD = 3

export function getLoadBalancedRankings(
  rankings: SMEMatchScore[],
  questions: ClarificationQuestion[],
  threshold: number = DEFAULT_THRESHOLD
): SMEMatchScore[] {
  // Count pending/sent questions per SME
  const pendingCounts = new Map<string, number>()
  for (const q of questions) {
    if (q.assignedSmeId && (q.status === 'pending' || q.status === 'sent')) {
      pendingCounts.set(
        q.assignedSmeId,
        (pendingCounts.get(q.assignedSmeId) || 0) + 1
      )
    }
  }

  return rankings.map((r) => ({
    ...r,
    overloaded: (pendingCounts.get(r.smeId) || 0) >= threshold,
  }))
}
