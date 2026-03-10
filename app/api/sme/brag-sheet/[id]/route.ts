import { NextResponse } from 'next/server'
import { loadData } from '@/lib/sme-store'
import { generateBragSheet } from '@/lib/analytics/brag-sheet-generator'
import { generateBragSheetMarkdown } from '@/lib/analytics/brag-sheet-markdown'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const url = new URL(request.url)
  const from = url.searchParams.get('from')
  const to = url.searchParams.get('to')
  const format = url.searchParams.get('format') || 'json'

  if (!from || !to) {
    return NextResponse.json(
      { error: 'from and to query params are required (YYYY-MM-DD)' },
      { status: 400 }
    )
  }

  const data = await loadData()

  try {
    const bragSheet = await generateBragSheet({
      smeId: id,
      period: { from, to },
      answers: data.answers,
      questions: data.questions,
      interactions: data.interactionLogs,
      referrals: data.referrals,
      documents: data.documents,
      roster: data.roster,
    })

    if (format === 'markdown') {
      const markdown = generateBragSheetMarkdown(bragSheet)
      return new Response(markdown, {
        headers: {
          'Content-Type': 'text/markdown',
          'Content-Disposition': `attachment; filename="brag-sheet-${id}.md"`,
        },
      })
    }

    return NextResponse.json(bragSheet)
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to generate brag sheet', detail: String(error) },
      { status: 500 }
    )
  }
}
