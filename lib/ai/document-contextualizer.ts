import type { UploadedDocument } from '@/lib/types'

type ContextMatch = {
  documentId: string
  excerpt: string
  relevance: number
}

export async function findRelevantContext(
  questionText: string,
  documents: UploadedDocument[]
): Promise<ContextMatch[]> {
  const matches: ContextMatch[] = []
  const questionLower = questionText.toLowerCase()
  const questionWords = questionLower.split(/\s+/).filter((w) => w.length > 3)

  for (const doc of documents) {
    if (doc.status !== 'processed') continue

    for (const extracted of doc.extractedAnswers) {
      const excerptLower = extracted.proposedAnswer.toLowerCase()
      const relevantExcerptLower = extracted.relevantExcerpt.toLowerCase()

      // Simple word overlap scoring
      let matchCount = 0
      for (const word of questionWords) {
        if (excerptLower.includes(word) || relevantExcerptLower.includes(word)) {
          matchCount++
        }
      }

      const relevance = questionWords.length > 0
        ? (matchCount / questionWords.length) * 100
        : 0

      if (relevance > 30) {
        matches.push({
          documentId: doc.id,
          excerpt: extracted.relevantExcerpt.slice(0, 300),
          relevance: Math.round(relevance),
        })
      }
    }
  }

  return matches.sort((a, b) => b.relevance - a.relevance)
}
