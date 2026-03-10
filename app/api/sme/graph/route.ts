import { NextResponse } from 'next/server'
import { loadData } from '@/lib/sme-store'
import { buildKnowledgeGraph } from '@/lib/graph/graph-builder'

export async function GET() {
  const data = await loadData()
  const graph = buildKnowledgeGraph(
    data.roster,
    data.questions,
    data.answers,
    data.referrals
  )
  return NextResponse.json(graph)
}
