import { generateObject } from 'ai'
import { z } from 'zod'
import { getModel, hasApiKey } from './provider'
import type { ClarificationQuestion, DocumentExtractedAnswer } from '@/lib/types'

const extractionResponseSchema = z.object({
  extractedAnswers: z.array(
    z.object({
      questionId: z.string(),
      proposedAnswer: z.string(),
      relevantExcerpt: z.string(),
      confidence: z.number(),
    })
  ),
})

/**
 * Heuristic-based mock extractor used when no AI API key is configured.
 * Searches for keyword matches between question text and document content.
 */
function mockExtractAnswersFromDocument(
  documentContent: string,
  questions: ClarificationQuestion[]
): DocumentExtractedAnswer[] {
  const contentLower = documentContent.toLowerCase()
  const sentences = documentContent.split(/[.!?\n]+/).filter((s) => s.trim().length > 10)

  return questions.map((q) => {
    const questionWords = q.questionText.toLowerCase().split(/\s+/).filter((w) => w.length > 3)

    // Find the sentence with the most keyword matches
    let bestSentence = ''
    let bestMatchCount = 0
    for (const sentence of sentences) {
      const sentenceLower = sentence.toLowerCase()
      const matchCount = questionWords.filter((w) => sentenceLower.includes(w)).length
      if (matchCount > bestMatchCount) {
        bestMatchCount = matchCount
        bestSentence = sentence.trim()
      }
    }

    const confidence = questionWords.length > 0
      ? Math.round((bestMatchCount / questionWords.length) * 80)
      : 10

    return {
      questionId: q.id,
      proposedAnswer: bestMatchCount > 0
        ? `Based on the document, a relevant passage was found: "${bestSentence.slice(0, 200)}..." (Auto-extracted via keyword matching — AI extraction unavailable)`
        : `The document does not appear to contain information directly addressing this question. (AI extraction unavailable — using keyword matching fallback)`,
      relevantExcerpt: bestSentence.slice(0, 300) || 'No relevant excerpt found.',
      confidence,
      accepted: false,
    }
  })
}

export async function extractAnswersFromDocument(
  documentContent: string,
  questions: ClarificationQuestion[]
): Promise<DocumentExtractedAnswer[]> {
  if (questions.length === 0) return []

  // Fall back to mock when no API key is configured
  if (!hasApiKey()) {
    console.log('[document-extractor] No API key configured, using mock extractor')
    return mockExtractAnswersFromDocument(documentContent, questions)
  }

  const questionsDescription = questions
    .map((q) => `- ID: ${q.id} | Question: "${q.questionText}"`)
    .join('\n')

  const result = await generateObject({
    model: getModel(),
    schema: extractionResponseSchema,
    prompt: `You are an expert at extracting answers to specific questions from technical documents about legacy software systems.

Given a document and a set of clarification questions, find the relevant information in the document that answers each question.

DOCUMENT CONTENT:
${documentContent.slice(0, 10000)}

QUESTIONS TO ANSWER:
${questionsDescription}

For each question:
1. Find the most relevant passage in the document that addresses the question
2. Propose a clear, well-structured answer based on the document content
3. Extract the specific excerpt from the document that supports the answer
4. Rate your confidence (0-100) that the document actually answers this question

If the document does not contain information relevant to a question, still include it with a low confidence score (0-20) and a proposed answer stating that the document does not address this question.

Return answers for ALL questions listed above.`,
  })

  return result.object.extractedAnswers.map((ea) => ({
    ...ea,
    accepted: false,
  }))
}
