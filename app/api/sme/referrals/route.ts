import { NextResponse } from 'next/server'
import { loadData, saveData } from '@/lib/sme-store'
import type { ReferralEdge } from '@/lib/types'

export async function GET() {
  const data = await loadData()
  return NextResponse.json(data.referrals)
}

export async function POST(request: Request) {
  const body = await request.json()
  const { fromSmeId, toSmeId, questionId, reason } = body as {
    fromSmeId: string
    toSmeId: string
    questionId: string
    reason?: string
  }

  if (!fromSmeId || !toSmeId || !questionId) {
    return NextResponse.json(
      { error: 'fromSmeId, toSmeId, and questionId are required' },
      { status: 400 }
    )
  }

  const data = await loadData()

  const referral: ReferralEdge = {
    id: `ref-${Date.now()}`,
    fromSmeId,
    toSmeId,
    questionId,
    reason,
    createdAt: new Date().toISOString(),
  }

  data.referrals.push(referral)

  // Update the question to reassign to the new SME
  const question = data.questions.find((q) => q.id === questionId)
  if (question) {
    question.assignedSmeId = toSmeId
    question.status = 'pending'
  }

  await saveData(data)
  return NextResponse.json(referral)
}
