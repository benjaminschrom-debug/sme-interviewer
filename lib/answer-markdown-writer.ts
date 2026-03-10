import { promises as fs } from 'fs'
import path from 'path'
import type {
  ClarificationQuestion,
  ClarificationAnswer,
  SME,
} from './types'

const MD_FILE = path.join(process.cwd(), 'clarification-answers.md')

function qualityLabel(quality?: string): string {
  switch (quality) {
    case 'very-detailed':
      return 'Very Detailed'
    case 'detailed':
      return 'Detailed'
    case 'needs-clarification':
      return 'Needs Additional Clarification'
    default:
      return 'Not yet evaluated'
  }
}

function sourceLabel(source: string): string {
  switch (source) {
    case 'direct-input':
      return 'Direct Input'
    case 'document-upload':
      return 'Document Upload'
    case 'voice-interview':
      return 'Voice Interview'
    default:
      return source
  }
}

export async function writeAnswersMarkdown(
  questions: ClarificationQuestion[],
  answers: ClarificationAnswer[],
  roster: SME[]
): Promise<void> {
  const smeMap = new Map(roster.map((s) => [s.id, s]))
  const answersByQuestion = new Map<string, ClarificationAnswer[]>()
  for (const a of answers) {
    const existing = answersByQuestion.get(a.questionId) || []
    existing.push(a)
    answersByQuestion.set(a.questionId, existing)
  }

  const questionsByModule = new Map<string, ClarificationQuestion[]>()
  for (const q of questions) {
    const existing = questionsByModule.get(q.sourceModuleId) || []
    existing.push(q)
    questionsByModule.set(q.sourceModuleId, existing)
  }

  const lines: string[] = [
    '# Clarification Questions & Answers',
    '',
    `> Auto-generated on ${new Date().toISOString()}`,
    '',
  ]

  for (const [moduleId, moduleQuestions] of questionsByModule) {
    lines.push(`## Module: ${moduleId}`, '')

    for (const q of moduleQuestions) {
      const sme = q.assignedSmeId ? smeMap.get(q.assignedSmeId) : null
      lines.push(`### Q: ${q.questionText}`, '')
      lines.push(`- **Status:** ${q.status}`)
      lines.push(`- **Priority:** ${q.priority}`)
      if (sme) {
        lines.push(`- **Assigned to:** ${sme.name} (${sme.role})`)
      }
      lines.push(`- **Created:** ${q.createdAt}`)
      if (q.sentAt) lines.push(`- **Sent:** ${q.sentAt}`)
      lines.push('')

      const qAnswers = answersByQuestion.get(q.id) || []
      if (qAnswers.length > 0) {
        for (const a of qAnswers) {
          const answerSme = smeMap.get(a.smeId)
          lines.push(`**Answer** (by ${answerSme?.name ?? 'Unknown'}):`, '')
          lines.push(`> ${a.answerText.replace(/\n/g, '\n> ')}`, '')
          lines.push(`- **Quality:** ${qualityLabel(a.quality)}`)
          if (a.qualityReasoning) {
            lines.push(`- **Quality Reasoning:** ${a.qualityReasoning}`)
          }
          lines.push(`- **Source:** ${sourceLabel(a.source)}`)
          lines.push(`- **Answered:** ${a.answeredAt}`)
          lines.push('')
        }
      } else {
        lines.push('*No answer received yet.*', '')
      }

      lines.push('---', '')
    }
  }

  if (questionsByModule.size === 0) {
    lines.push('*No clarification questions have been created yet.*', '')
  }

  await fs.writeFile(MD_FILE, lines.join('\n'), 'utf-8')
}
