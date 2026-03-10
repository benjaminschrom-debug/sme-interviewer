import { generateObject } from 'ai'
import { z } from 'zod'
import { getModel } from '@/lib/ai/provider'
import type {
  SME,
  ClarificationAnswer,
  ClarificationQuestion,
  InteractionLog,
  ReferralEdge,
  UploadedDocument,
  BragSheetData,
  AnswerQuality,
} from '@/lib/types'

const HOURS_SAVED: Record<AnswerQuality, number> = {
  'very-detailed': 4,
  'detailed': 2,
  'needs-clarification': 1,
}

const impactSummarySchema = z.object({
  summary: z.string(),
})

async function generateImpactSummary(data: BragSheetData): Promise<string> {
  try {
    const result = await generateObject({
      model: getModel(),
      schema: impactSummarySchema,
      prompt: `Write a brief (2-3 sentence) professional impact summary for a subject matter expert's performance review.

Name: ${data.smeName}
Role: ${data.smeRole}
Period: ${data.period.from} to ${data.period.to}
Questions Answered: ${data.metrics.questionsAnswered}
Modules Helped: ${data.metrics.uniqueModulesHelped}
Domains: ${data.metrics.uniqueDomainsHelped.join(', ')}
Average Quality: ${data.metrics.averageQualityScore.toFixed(1)}/3
Hours Saved: ~${data.metrics.estimatedHoursSaved}h
Referrals Received: ${data.metrics.referralsReceived}
Helpful Votes: ${data.metrics.helpfulVotes}

Write a concise, professional summary highlighting their impact.`,
    })
    return result.object.summary
  } catch {
    return `${data.smeName} contributed ${data.metrics.questionsAnswered} answers across ${data.metrics.uniqueModulesHelped} modules during this period, saving an estimated ${data.metrics.estimatedHoursSaved} hours of engineering time.`
  }
}

export async function generateBragSheet(params: {
  smeId: string
  period: { from: string; to: string }
  answers: ClarificationAnswer[]
  questions: ClarificationQuestion[]
  interactions: InteractionLog[]
  referrals: ReferralEdge[]
  documents: UploadedDocument[]
  roster: SME[]
}): Promise<BragSheetData> {
  const { smeId, period, answers, questions, interactions, referrals, documents, roster } = params

  const sme = roster.find((s) => s.id === smeId)
  if (!sme) throw new Error(`SME ${smeId} not found`)

  const from = new Date(period.from).getTime()
  const to = new Date(period.to).getTime()

  // Filter answers by period
  const periodAnswers = answers.filter(
    (a) => a.smeId === smeId && new Date(a.answeredAt).getTime() >= from && new Date(a.answeredAt).getTime() <= to
  )

  // Get unique modules helped
  const moduleIds = new Set<string>()
  const domainSet = new Set<string>()
  for (const a of periodAnswers) {
    const q = questions.find((q) => q.id === a.questionId)
    if (q) {
      moduleIds.add(q.sourceModuleId)
    }
  }

  // Get domains from roster SME
  for (const d of sme.expertiseDomains) {
    domainSet.add(d)
  }

  // Quality counts
  let veryDetailedCount = 0
  let detailedCount = 0
  let needsClarificationCount = 0
  let qualitySum = 0
  let qualityCount = 0

  for (const a of periodAnswers) {
    if (a.quality === 'very-detailed') { veryDetailedCount++; qualitySum += 3; qualityCount++ }
    else if (a.quality === 'detailed') { detailedCount++; qualitySum += 2; qualityCount++ }
    else if (a.quality === 'needs-clarification') { needsClarificationCount++; qualitySum += 1; qualityCount++ }
  }

  // Hours saved
  const estimatedHoursSaved = periodAnswers.reduce((sum, a) => {
    return sum + (a.quality ? HOURS_SAVED[a.quality] : 2)
  }, 0)

  // Referrals received in period
  const periodReferrals = referrals.filter(
    (r) => r.toSmeId === smeId && new Date(r.createdAt).getTime() >= from && new Date(r.createdAt).getTime() <= to
  )

  // Helpful votes in period
  const periodVotes = interactions.filter(
    (i) => i.targetSmeId === smeId && i.type === 'helpful-vote' && new Date(i.createdAt).getTime() >= from && new Date(i.createdAt).getTime() <= to
  )

  // Documents uploaded in period
  const periodDocs = documents.filter(
    (d) => d.smeId === smeId && new Date(d.uploadedAt).getTime() >= from && new Date(d.uploadedAt).getTime() <= to
  )

  // Top answers
  const topAnswers = periodAnswers
    .filter((a) => a.quality === 'very-detailed' || a.quality === 'detailed')
    .slice(0, 5)
    .map((a) => {
      const q = questions.find((q) => q.id === a.questionId)
      return {
        questionText: q?.questionText || 'Unknown question',
        quality: a.quality!,
        module: q?.sourceModuleId || 'unknown',
      }
    })

  const data: BragSheetData = {
    smeId,
    smeName: sme.name,
    smeRole: sme.role,
    period,
    metrics: {
      questionsAnswered: periodAnswers.length,
      uniqueModulesHelped: moduleIds.size,
      uniqueDomainsHelped: Array.from(domainSet),
      averageQualityScore: qualityCount > 0 ? qualitySum / qualityCount : 0,
      veryDetailedCount,
      detailedCount,
      needsClarificationCount,
      estimatedHoursSaved,
      referralsReceived: periodReferrals.length,
      helpfulVotes: periodVotes.length,
      documentsUploaded: periodDocs.length,
    },
    topAnswers,
    impactSummary: '',
  }

  data.impactSummary = await generateImpactSummary(data)

  return data
}
