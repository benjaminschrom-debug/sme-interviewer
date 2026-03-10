import { NextResponse } from 'next/server'
import { loadData, saveData } from '@/lib/sme-store'
import type { InteractionLog } from '@/lib/types'

export async function GET() {
  const data = await loadData()
  return NextResponse.json(data.interactionLogs)
}

export async function POST(request: Request) {
  const body = await request.json()
  const { type, targetSmeId, questionId, answerId } = body as {
    type: InteractionLog['type']
    targetSmeId: string
    questionId?: string
    answerId?: string
  }

  if (!type || !targetSmeId) {
    return NextResponse.json(
      { error: 'type and targetSmeId are required' },
      { status: 400 }
    )
  }

  const data = await loadData()

  const interaction: InteractionLog = {
    id: `int-${Date.now()}`,
    type,
    targetSmeId,
    questionId,
    answerId,
    createdAt: new Date().toISOString(),
  }

  data.interactionLogs.push(interaction)
  await saveData(data)

  return NextResponse.json(interaction)
}
