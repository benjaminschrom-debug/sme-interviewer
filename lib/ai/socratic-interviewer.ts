import { generateObject } from 'ai'
import { z } from 'zod'
import { getModel, hasApiKey } from './provider'

const followUpSchema = z.object({
  needsFollowUp: z.boolean(),
  followUpQuestion: z.string().optional(),
  reasoning: z.string(),
})

/**
 * Heuristic-based mock follow-up generator used when no AI API key is configured.
 * This allows the Socratic interview feature to be tested end-to-end without
 * requiring an external AI provider.
 */
function generateMockFollowUp(params: {
  question: string
  answer: string
}): { followUp: string; reasoning: string } | null {
  const { question, answer } = params
  const wordCount = answer.split(/\s+/).filter(Boolean).length
  const lowerAnswer = answer.toLowerCase()

  // Short answers always need follow-up
  if (wordCount < 15) {
    return {
      followUp: `That's helpful context. Could you elaborate a bit more on your answer? Specifically, what are the key details or edge cases related to: "${question}"`,
      reasoning: `The answer was brief (${wordCount} words) and likely contains hidden knowledge that could be extracted with a targeted follow-up.`,
    }
  }

  // Vague language triggers follow-up
  const vagueTerms = ['usually', 'probably', 'i think', 'maybe', 'sometimes', 'sort of', 'kind of', 'not sure', 'might']
  const usedVagueTerm = vagueTerms.find((term) => lowerAnswer.includes(term))
  if (usedVagueTerm) {
    return {
      followUp: `You mentioned "${usedVagueTerm}" — can you be more specific about when this applies and when it doesn't? Are there particular conditions or scenarios that determine the behavior?`,
      reasoning: `The answer contains hedging language ("${usedVagueTerm}") suggesting the expert has more precise knowledge that could be drawn out.`,
    }
  }

  // References to other systems/code trigger follow-up
  const technicalRefs = ['the system', 'the code', 'the module', 'legacy', 'database', 'api', 'service', 'function', 'class']
  const usedTechRef = technicalRefs.find((term) => lowerAnswer.includes(term))
  if (usedTechRef && wordCount < 40) {
    return {
      followUp: `You referenced "${usedTechRef}" — could you walk me through how that works in more detail? What are the important behaviors or quirks that someone new to this codebase should know about?`,
      reasoning: `The answer mentions technical concepts ("${usedTechRef}") that likely have deeper implementation details worth capturing.`,
    }
  }

  // Comprehensive answers don't need follow-up
  return null
}

export async function generateFollowUp(params: {
  question: string
  answer: string
  specContext?: string
}): Promise<{ followUp: string; reasoning: string } | null> {
  const { question, answer, specContext } = params

  // Fall back to mock when no API key is configured
  if (!hasApiKey()) {
    console.log('[socratic-interviewer] No API key configured, using mock follow-up generator')
    return generateMockFollowUp({ question, answer })
  }

  const result = await generateObject({
    model: getModel(),
    schema: followUpSchema,
    prompt: `You are a Socratic interviewer extracting knowledge from a subject matter expert during a legacy code analysis session.

The expert was asked a clarification question and provided an answer. Evaluate whether the answer is complete enough or if a targeted follow-up question would extract more useful detail.

ORIGINAL QUESTION: "${question}"

EXPERT'S ANSWER: "${answer}"

${specContext ? `SPECIFICATION CONTEXT:\n${specContext.slice(0, 500)}` : ''}

Determine if a follow-up question is needed. A follow-up IS needed when:
- The answer is vague, uses words like "usually", "probably", "I think"
- The answer is very short (under 20 words) for a complex question
- The answer mentions something interesting that deserves deeper exploration
- The answer references specific code, patterns, or decisions that could be elaborated on

A follow-up is NOT needed when:
- The answer is detailed and comprehensive
- The answer directly and completely addresses the question
- The answer acknowledges the expert doesn't know

If a follow-up is needed, generate a specific, targeted question that would extract the most useful additional detail. Make it conversational and non-confrontational.`,
  })

  if (result.object.needsFollowUp && result.object.followUpQuestion) {
    return {
      followUp: result.object.followUpQuestion,
      reasoning: result.object.reasoning,
    }
  }

  return null
}
