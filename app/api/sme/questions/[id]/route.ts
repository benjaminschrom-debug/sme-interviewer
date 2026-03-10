import { NextResponse } from 'next/server'
import { loadData, saveData } from '@/lib/sme-store'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const data = await loadData()
  const question = data.questions.find((q) => q.id === id)

  if (!question) {
    return NextResponse.json({ error: 'Question not found' }, { status: 404 })
  }

  return NextResponse.json(question)
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const body = await request.json()
  const data = await loadData()
  const index = data.questions.findIndex((q) => q.id === id)

  if (index === -1) {
    return NextResponse.json({ error: 'Question not found' }, { status: 404 })
  }

  data.questions[index] = {
    ...data.questions[index],
    ...body,
  }

  await saveData(data)
  return NextResponse.json(data.questions[index])
}
