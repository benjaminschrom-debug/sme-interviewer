import { generateObject } from 'ai'
import { z } from 'zod'
import { getModel, hasApiKey } from './provider'
import type { AnswerQuality } from '@/lib/types'

const qualityResponseSchema = z.object({
  quality: z.enum(['very-detailed', 'detailed', 'needs-clarification']),
  reasoning: z.string(),
})

/**
 * Heuristic-based mock evaluator used when no AI API key is configured.
 */
function mockEvaluateAnswerQuality(
  questionText: string,
  answerText: string
): { quality: AnswerQuality; reasoning: string } {
  const wordCount = answerText.split(/\s+/).filter(Boolean).length

  if (wordCount > 80) {
    return {
      quality: 'very-detailed',
      reasoning: `The answer is ${wordCount} words long, suggesting a comprehensive response. (Evaluated via heuristic — AI evaluation unavailable)`,
    }
  }

  if (wordCount > 30) {
    return {
      quality: 'detailed',
      reasoning: `The answer is ${wordCount} words long, suggesting an adequate response. (Evaluated via heuristic — AI evaluation unavailable)`,
    }
  }

  return {
    quality: 'needs-clarification',
    reasoning: `The answer is only ${wordCount} words long, which is likely too brief for a comprehensive response. (Evaluated via heuristic — AI evaluation unavailable)`,
  }
}

export async function evaluateAnswerQuality(
  questionText: string,
  answerText: string,
  specContext?: string
): Promise<{ quality: AnswerQuality; reasoning: string }> {
  // Fall back to mock when no API key is configured
  if (!hasApiKey()) {
    console.log('[answer-evaluator] No API key configured, using mock evaluator')
    return mockEvaluateAnswerQuality(questionText, answerText)
  }

  const result = await generateObject({
    model: getModel(),
    schema: qualityResponseSchema,
    prompt: `You are an expert at evaluating the quality of answers to technical clarification questions about legacy software systems.

Evaluate the following answer to determine its quality level.

QUESTION: "${questionText}"

ANSWER: "${answerText}"

${specContext ? `SPECIFICATION CONTEXT (for reference):\n${specContext.slice(0, 500)}` : ''}

Rate the answer quality as one of:
- "very-detailed": The answer is comprehensive, addresses the question fully with specific details, numbers, examples, or actionable information. It leaves no ambiguity and provides enough information to make informed technical decisions.
- "detailed": The answer is adequate and covers the core of the question. It provides useful information but may lack some specifics, edge cases, or supporting details.
- "needs-clarification": The answer is vague, incomplete, only partially addresses the question, or raises new questions that need to be answered. It does not provide enough information to make confident decisions.

Provide a brief reasoning for your assessment.`,
  })

  return result.object
}
