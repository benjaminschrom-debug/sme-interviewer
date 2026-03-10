import { NextResponse } from 'next/server'
import { loadData, saveData } from '@/lib/sme-store'
import { smeFormSchema } from '@/lib/validations/sme-schema'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const data = await loadData()
  const sme = data.roster.find((s) => s.id === id)

  if (!sme) {
    return NextResponse.json({ error: 'SME not found' }, { status: 404 })
  }

  return NextResponse.json(sme)
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const body = await request.json()
  const parsed = smeFormSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  const data = await loadData()
  const index = data.roster.findIndex((s) => s.id === id)

  if (index === -1) {
    return NextResponse.json({ error: 'SME not found' }, { status: 404 })
  }

  data.roster[index] = {
    ...data.roster[index],
    ...parsed.data,
    updatedAt: new Date().toISOString(),
  }

  await saveData(data)
  return NextResponse.json(data.roster[index])
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const data = await loadData()
  const index = data.roster.findIndex((s) => s.id === id)

  if (index === -1) {
    return NextResponse.json({ error: 'SME not found' }, { status: 404 })
  }

  data.roster.splice(index, 1)
  await saveData(data)

  return NextResponse.json({ success: true })
}
