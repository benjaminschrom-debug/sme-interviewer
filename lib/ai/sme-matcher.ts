import { generateObject } from 'ai'
import { z } from 'zod'
import { getMatchingModel, hasApiKey } from './provider'
import { getDomainsForModule } from './domain-mapping'
import { generateEmbedding, findTopMatches } from './embeddings'
import { getOrCreateEmbeddings } from './embedding-store'
import type { SME, SMEMatchScore, ExpertiseDomain } from '@/lib/types'

/**
 * How many top candidates (by embedding similarity) to forward to the LLM.
 * Embeddings already narrow the field accurately; the LLM only needs to
 * add nuanced reasoning over this small set, keeping the prompt short and fast.
 */
const EMBEDDING_PREFILTER_K = 5

const matchResponseSchema = z.object({
  rankings: z.array(
    z.object({
      smeId: z.string(),
      score: z.number(),
      reasoning: z.string(),
    })
  ),
})

function computeDomainOverlap(
  smeDomains: ExpertiseDomain[],
  moduleDomains: ExpertiseDomain[]
): number {
  if (moduleDomains.length === 0) return 50
  const overlap = smeDomains.filter((d) => moduleDomains.includes(d)).length
  return (overlap / moduleDomains.length) * 100
}

/**
 * Heuristic-based mock matcher used when no AI API key is configured.
 * Scores based on domain overlap and keyword matching against expertise descriptions.
 */
function mockMatchSMEToQuestion(params: {
  questionText: string
  moduleId: string
  roster: SME[]
}): SMEMatchScore[] {
  const { questionText, moduleId, roster } = params
  const relevantDomains = getDomainsForModule(moduleId)
  const questionLower = questionText.toLowerCase()

  const scored = roster.map((sme) => {
    // Domain overlap score (0-50)
    const domainOverlap = relevantDomains.length > 0
      ? (sme.expertiseDomains.filter((d) => relevantDomains.includes(d)).length / relevantDomains.length) * 50
      : 25

    // Keyword match score (0-30) — check if question words appear in expertise description
    const expertiseLower = `${sme.expertiseDescription} ${sme.role}`.toLowerCase()
    const questionWords = questionLower.split(/\s+/).filter((w) => w.length > 3)
    const matchingWords = questionWords.filter((w) => expertiseLower.includes(w))
    const keywordScore = questionWords.length > 0
      ? (matchingWords.length / questionWords.length) * 30
      : 15

    // Base score for having relevant domains at all (0-20)
    const hasDomains = sme.expertiseDomains.length > 0 ? 20 : 10

    const score = Math.round((domainOverlap + keywordScore + hasDomains) * 10) / 10

    return {
      smeId: sme.id,
      score,
      reasoning: `Heuristic match: ${Math.round(domainOverlap)}% domain overlap, ${matchingWords.length}/${questionWords.length} keyword matches. (AI matching unavailable — using rule-based fallback)`,
    }
  })

  return scored.sort((a, b) => b.score - a.score)
}

export async function matchSMEToQuestion(params: {
  questionText: string
  specContent: string
  moduleId: string
  moduleName: string
  roster: SME[]
}): Promise<SMEMatchScore[]> {
  const { questionText, specContent, moduleId, moduleName, roster } = params
  const relevantDomains = getDomainsForModule(moduleId)

  // Fall back to mock when no API key is configured
  if (!hasApiKey()) {
    console.log('[sme-matcher] No API key configured, using mock matcher')
    return mockMatchSMEToQuestion({ questionText, moduleId, roster })
  }

  // 1. Load SME embeddings (cached) and embed the query in parallel
  const embeddingScores = new Map<string, number>()
  // Default candidate set: full roster (used if embeddings are unavailable)
  let candidates = roster
  try {
    const [smeEmbeddings, queryEmbedding] = await Promise.all([
      getOrCreateEmbeddings(roster),
      generateEmbedding(questionText),
    ])

    // Pre-filter: only forward the top-K most similar SMEs to the LLM.
    // Embeddings already identify the best semantic matches; sending fewer
    // candidates keeps the prompt short and the LLM fast without sacrificing accuracy.
    const topK = Math.min(EMBEDDING_PREFILTER_K, roster.length)
    const topMatches = findTopMatches(queryEmbedding, smeEmbeddings, topK)
    const topIds = new Set(topMatches.map((m) => m.smeId))
    candidates = roster.filter((s) => topIds.has(s.id))
    for (const m of topMatches) {
      embeddingScores.set(m.smeId, m.score * 100)
    }
  } catch {
    // Embedding service unavailable — fall back to full roster for LLM
    console.warn('[sme-matcher] Embedding unavailable, using full roster for LLM ranking')
  }

  // 2. Compute domain overlap scores (candidates only)
  const domainScores = new Map<string, number>()
  for (const sme of candidates) {
    domainScores.set(sme.id, computeDomainOverlap(sme.expertiseDomains, relevantDomains))
  }

  // 3. LLM ranking — fast model over the small pre-filtered candidate set
  const rosterDescription = candidates
    .map(
      (sme) =>
        `- ID: ${sme.id} | Name: ${sme.name} | Role: ${sme.role} | Expertise: ${sme.expertiseDescription} | Domains: ${sme.expertiseDomains.join(', ')}`
    )
    .join('\n')

  const result = await generateObject({
    model: getMatchingModel(),
    schema: matchResponseSchema,
    prompt: `You are an expert at matching clarification questions to subject matter experts.

Given a clarification question that arose during legacy code analysis, and a roster of available SMEs, rank which SME is best suited to answer this question.

QUESTION: "${questionText}"

MODULE CONTEXT: ${moduleName} (ID: ${moduleId})
RELEVANT EXPERTISE DOMAINS: ${relevantDomains.join(', ')}

SPECIFICATION EXCERPT (first 500 characters):
${specContent.slice(0, 500)}

AVAILABLE SMEs:
${rosterDescription}

Return a ranked list of ALL SMEs with scores (0-100) and brief reasoning for each. The most suitable SME should have the highest score. Consider:
1. How well the SME's expertise domains match the module's domains
2. How relevant the SME's role and expertise description are to the specific question
3. The SME's depth of knowledge about the relevant area

Return all SMEs ranked from highest to lowest score.`,
  })

  // 4. Combine scores: 0.4 * embedding + 0.3 * domainOverlap + 0.3 * llm
  const hasEmbeddings = embeddingScores.size > 0
  const combined: SMEMatchScore[] = result.object.rankings.map((r) => {
    const embScore = embeddingScores.get(r.smeId) || 0
    const domScore = domainScores.get(r.smeId) || 0
    const llmScore = r.score

    const finalScore = hasEmbeddings
      ? 0.4 * embScore + 0.3 * domScore + 0.3 * llmScore
      : 0.5 * domScore + 0.5 * llmScore

    return {
      smeId: r.smeId,
      score: Math.round(finalScore * 10) / 10,
      reasoning: r.reasoning,
      embeddingScore: hasEmbeddings ? Math.round(embScore * 10) / 10 : undefined,
    }
  })

  return combined.sort((a, b) => b.score - a.score)
}
