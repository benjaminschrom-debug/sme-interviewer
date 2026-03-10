import type {
  ClarificationAnswer,
  ReferralEdge,
  InteractionLog,
  ClarificationQuestion,
  ReputationScore,
} from '@/lib/types'

const WEIGHTS = {
  contributions: 0.35,
  helpfulVotes: 0.25,
  graphCentrality: 0.2,
  freshness: 0.2,
}

const FRESHNESS_HALF_LIFE_DAYS = 30

function normalize(value: number, max: number): number {
  if (max === 0) return 0
  return Math.min(100, (value / max) * 100)
}

function computeFreshness(mostRecentAnswerDate: string | undefined): number {
  if (!mostRecentAnswerDate) return 0
  const now = Date.now()
  const answeredAt = new Date(mostRecentAnswerDate).getTime()
  const daysSince = (now - answeredAt) / (1000 * 60 * 60 * 24)
  // Exponential decay with 30-day half-life
  return 100 * Math.pow(0.5, daysSince / FRESHNESS_HALF_LIFE_DAYS)
}

export function calculateReputationScore(
  smeId: string,
  answers: ClarificationAnswer[],
  referrals: ReferralEdge[],
  interactions: InteractionLog[],
  questions: ClarificationQuestion[],
  totalSMEs: number
): ReputationScore {
  // Contributions: count of answers by this SME
  const smeAnswers = answers.filter((a) => a.smeId === smeId)
  const contributions = smeAnswers.length

  // Helpful votes targeting this SME
  const helpfulVotes = interactions.filter(
    (i) => i.targetSmeId === smeId && i.type === 'helpful-vote'
  ).length

  // Graph centrality: referrals received + made / (totalSMEs - 1)
  const refsReceived = referrals.filter((r) => r.toSmeId === smeId).length
  const refsMade = referrals.filter((r) => r.fromSmeId === smeId).length
  const graphCentrality =
    totalSMEs > 1 ? ((refsReceived + refsMade) / (totalSMEs - 1)) * 100 : 0

  // Freshness: most recent answer
  const sortedAnswers = [...smeAnswers].sort(
    (a, b) => new Date(b.answeredAt).getTime() - new Date(a.answeredAt).getTime()
  )
  const freshnessScore = computeFreshness(sortedAnswers[0]?.answeredAt)

  // Pending questions count
  const pendingQuestions = questions.filter(
    (q) => q.assignedSmeId === smeId && (q.status === 'pending' || q.status === 'sent')
  ).length

  // Find max values across all SMEs for normalization — approximate using this SME's data
  // In practice the caller should compute across all SMEs; here we normalize to 100 scale
  const normalizedContributions = Math.min(100, contributions * 10)
  const normalizedVotes = Math.min(100, helpfulVotes * 20)
  const normalizedCentrality = Math.min(100, graphCentrality)

  const totalScore =
    WEIGHTS.contributions * normalizedContributions +
    WEIGHTS.helpfulVotes * normalizedVotes +
    WEIGHTS.graphCentrality * normalizedCentrality +
    WEIGHTS.freshness * freshnessScore

  return {
    smeId,
    contributions,
    helpfulVotes,
    graphCentrality: normalizedCentrality,
    freshnessScore,
    totalScore: Math.round(totalScore * 10) / 10,
    pendingQuestions,
  }
}

export function calculateAllReputationScores(
  roster: { id: string }[],
  answers: ClarificationAnswer[],
  referrals: ReferralEdge[],
  interactions: InteractionLog[],
  questions: ClarificationQuestion[]
): ReputationScore[] {
  return roster.map((sme) =>
    calculateReputationScore(
      sme.id,
      answers,
      referrals,
      interactions,
      questions,
      roster.length
    )
  )
}
