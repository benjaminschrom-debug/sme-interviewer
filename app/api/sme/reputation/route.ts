import { NextResponse } from 'next/server'
import { loadData } from '@/lib/sme-store'
import { calculateAllReputationScores } from '@/lib/scoring/reputation-calculator'

export async function GET() {
  const data = await loadData()
  const scores = calculateAllReputationScores(
    data.roster,
    data.answers,
    data.referrals,
    data.interactionLogs,
    data.questions
  )
  return NextResponse.json(scores)
}
