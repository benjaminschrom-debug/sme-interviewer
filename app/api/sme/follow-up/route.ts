import { NextResponse } from 'next/server'
import { generateFollowUp } from '@/lib/ai/socratic-interviewer'

export async function POST(request: Request) {
  const body = await request.json()
  const { question, answer, specContext } = body as {
    question: string
    answer: string
    specContext?: string
  }

  if (!question || !answer) {
    return NextResponse.json(
      { error: 'question and answer are required' },
      { status: 400 }
    )
  }

  try {
    const result = await generateFollowUp({ question, answer, specContext })
    return NextResponse.json({ followUp: result })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[follow-up] Error generating follow-up:', message)
    return NextResponse.json(
      { error: 'Failed to generate follow-up', details: message },
      { status: 500 }
    )
  }
}
