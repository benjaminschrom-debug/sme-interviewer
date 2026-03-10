import { NextResponse } from 'next/server'
import { loadData, saveData } from '@/lib/sme-store'
import { writeAnswersMarkdown } from '@/lib/answer-markdown-writer'

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const data = await loadData()
  const answerIndex = data.answers.findIndex((a) => a.id === id)

  if (answerIndex === -1) {
    return NextResponse.json({ error: 'Answer not found' }, { status: 404 })
  }

  const answer = data.answers[answerIndex]
  const question = data.questions.find((q) => q.id === answer.questionId)

  if (!question) {
    return NextResponse.json(
      { error: 'Associated question not found' },
      { status: 404 }
    )
  }

  // AI quality evaluation will be wired in Step 10 (answer-evaluator.ts)
  // For now, use a placeholder that will be replaced with the real AI call
  try {
    const { evaluateAnswerQuality } = await import('@/lib/ai/answer-evaluator')
    const result = await evaluateAnswerQuality(
      question.questionText,
      answer.answerText
    )

    data.answers[answerIndex].quality = result.quality
    data.answers[answerIndex].qualityReasoning = result.reasoning

    await saveData(data)
    await writeAnswersMarkdown(data.questions, data.answers, data.roster)

    return NextResponse.json({
      quality: result.quality,
      reasoning: result.reasoning,
    })
  } catch {
    // If AI is not configured yet, return a default
    return NextResponse.json({
      quality: 'detailed',
      reasoning: 'AI evaluation not yet configured. Default rating applied.',
    })
  }
}
