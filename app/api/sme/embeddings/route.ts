import { NextResponse } from 'next/server'
import { loadData } from '@/lib/sme-store'
import { getOrCreateEmbeddings, regenerateAllEmbeddings } from '@/lib/ai/embedding-store'

export async function GET() {
  try {
    const data = await loadData()
    const embeddings = await getOrCreateEmbeddings(data.roster)
    return NextResponse.json({
      count: embeddings.length,
      smeIds: embeddings.map((e) => e.smeId),
    })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to load embeddings', detail: String(error) },
      { status: 500 }
    )
  }
}

export async function POST() {
  try {
    const data = await loadData()
    const embeddings = await regenerateAllEmbeddings(data.roster)
    return NextResponse.json({
      message: 'Regenerated all embeddings',
      count: embeddings.length,
    })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to regenerate embeddings', detail: String(error) },
      { status: 500 }
    )
  }
}
