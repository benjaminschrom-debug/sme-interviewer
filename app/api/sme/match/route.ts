import { NextResponse } from 'next/server'
import { loadData } from '@/lib/sme-store'
import { getLoadBalancedRankings } from '@/lib/scoring/load-balancer'

export async function POST(request: Request) {
  const body = await request.json()
  const { questionText, specContent, moduleId, moduleName } = body as {
    questionText?: string
    specContent?: string
    moduleId?: string
    moduleName?: string
  }

  if (!questionText) {
    return NextResponse.json(
      { error: 'questionText is required' },
      { status: 400 }
    )
  }

  const data = await loadData()

  if (data.roster.length === 0) {
    return NextResponse.json(
      { error: 'No SMEs in roster. Please add SMEs first.' },
      { status: 400 }
    )
  }

  try {
    const { matchSMEToQuestion } = await import('@/lib/ai/sme-matcher')
    const rankings = await matchSMEToQuestion({
      questionText,
      specContent: specContent || '',
      moduleId: moduleId || '',
      moduleName: moduleName || '',
      roster: data.roster,
    })

    const balanced = getLoadBalancedRankings(rankings, data.questions)

    return NextResponse.json({ rankings: balanced })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[match] Error in AI matching:', message)
    return NextResponse.json(
      { error: 'AI matching not yet configured or failed', details: message },
      { status: 500 }
    )
  }
}
