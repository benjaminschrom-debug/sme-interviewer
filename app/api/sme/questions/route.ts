import { NextResponse } from 'next/server'
import { loadData, saveData } from '@/lib/sme-store'
import type { ClarificationQuestion } from '@/lib/types'

export async function GET() {
  const data = await loadData()
  return NextResponse.json(data.questions)
}

export async function POST(request: Request) {
  const body = await request.json()

  const {
    questionText,
    sourceSpecId,
    sourceModuleId,
    priority = 'medium',
  } = body as {
    questionText?: string
    sourceSpecId?: string
    sourceModuleId?: string
    priority?: string
  }

  if (!questionText || !sourceSpecId || !sourceModuleId) {
    return NextResponse.json(
      { error: 'questionText, sourceSpecId, and sourceModuleId are required' },
      { status: 400 }
    )
  }

  const data = await loadData()

  const question: ClarificationQuestion = {
    id: crypto.randomUUID(),
    questionText,
    sourceSpecId,
    sourceModuleId,
    priority: priority as ClarificationQuestion['priority'],
    status: 'pending',
    assignedSmeId: null,
    channelUsed: null,
    createdAt: new Date().toISOString(),
  }

  data.questions.push(question)
  await saveData(data)

  return NextResponse.json(question, { status: 201 })
}
