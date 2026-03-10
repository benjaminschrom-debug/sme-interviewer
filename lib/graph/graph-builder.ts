import type {
  SME,
  ClarificationQuestion,
  ClarificationAnswer,
  ReferralEdge,
  KnowledgeGraphData,
  KnowledgeGraphNode,
  KnowledgeGraphEdge,
} from '@/lib/types'

export function buildKnowledgeGraph(
  roster: SME[],
  questions: ClarificationQuestion[],
  answers: ClarificationAnswer[],
  referrals: ReferralEdge[]
): KnowledgeGraphData {
  // Count answers per SME
  const answersPerSME = new Map<string, number>()
  for (const a of answers) {
    answersPerSME.set(a.smeId, (answersPerSME.get(a.smeId) || 0) + 1)
  }

  // Count referrals made/received per SME
  const referralsMade = new Map<string, number>()
  const referralsReceived = new Map<string, number>()
  for (const r of referrals) {
    referralsMade.set(r.fromSmeId, (referralsMade.get(r.fromSmeId) || 0) + 1)
    referralsReceived.set(r.toSmeId, (referralsReceived.get(r.toSmeId) || 0) + 1)
  }

  // Build edge map: aggregate referrals between pairs
  const edgeKey = (from: string, to: string) => `${from}→${to}`
  const edgeMap = new Map<string, { source: string; target: string; weight: number; questionIds: string[] }>()
  for (const r of referrals) {
    const key = edgeKey(r.fromSmeId, r.toSmeId)
    const existing = edgeMap.get(key)
    if (existing) {
      existing.weight++
      if (!existing.questionIds.includes(r.questionId)) {
        existing.questionIds.push(r.questionId)
      }
    } else {
      edgeMap.set(key, {
        source: r.fromSmeId,
        target: r.toSmeId,
        weight: 1,
        questionIds: [r.questionId],
      })
    }
  }

  // Compute degree centrality (in + out degree) / (N - 1)
  const totalSMEs = roster.length
  const degreeCounts = new Map<string, number>()
  for (const edge of edgeMap.values()) {
    degreeCounts.set(edge.source, (degreeCounts.get(edge.source) || 0) + 1)
    degreeCounts.set(edge.target, (degreeCounts.get(edge.target) || 0) + 1)
  }

  const nodes: KnowledgeGraphNode[] = roster.map((sme) => ({
    id: sme.id,
    name: sme.name,
    role: sme.role,
    domains: sme.expertiseDomains,
    questionsAnswered: answersPerSME.get(sme.id) || 0,
    referralsReceived: referralsReceived.get(sme.id) || 0,
    referralsMade: referralsMade.get(sme.id) || 0,
    graphCentrality:
      totalSMEs > 1
        ? (degreeCounts.get(sme.id) || 0) / (totalSMEs - 1)
        : 0,
  }))

  const edges: KnowledgeGraphEdge[] = Array.from(edgeMap.values())

  return { nodes, edges }
}
