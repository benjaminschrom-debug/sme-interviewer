import { NextResponse } from 'next/server'
import { loadData, saveData } from '@/lib/sme-store'
import { writeAnswersMarkdown } from '@/lib/answer-markdown-writer'
import type { ClarificationAnswer } from '@/lib/types'

export async function GET() {
  const data = await loadData()
  return NextResponse.json(data.answers)
}

export async function POST(request: Request) {
  const body = await request.json()

  const {
    questionId,
    smeId,
    answerText,
    confidence,
    followUpNeeded = false,
    channelUsed = 'email',
    source = 'direct-input',
    sourceDocumentId,
    originalProposedAnswer,
  } = body as Partial<ClarificationAnswer> & {
    questionId: string
    smeId: string
    answerText: string
  }

  if (!questionId || !smeId || !answerText) {
    return NextResponse.json(
      { error: 'questionId, smeId, and answerText are required' },
      { status: 400 }
    )
  }

  const data = await loadData()

  const answer: ClarificationAnswer = {
    id: crypto.randomUUID(),
    questionId,
    smeId,
    answerText,
    confidence: confidence as ClarificationAnswer['confidence'],
    followUpNeeded,
    answeredAt: new Date().toISOString(),
    channelUsed: channelUsed as ClarificationAnswer['channelUsed'],
    source: (source as ClarificationAnswer['source']) || 'direct-input',
    sourceDocumentId,
    originalProposedAnswer,
  }

  data.answers.push(answer)

  // Update the corresponding question status
  const qIndex = data.questions.findIndex((q) => q.id === questionId)
  if (qIndex !== -1) {
    data.questions[qIndex].status = 'answered'
    data.questions[qIndex].answeredAt = answer.answeredAt
  }

  await saveData(data)

  // Update the markdown file
  await writeAnswersMarkdown(data.questions, data.answers, data.roster)

  return NextResponse.json(answer, { status: 201 })
}
