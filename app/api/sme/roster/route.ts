import { NextResponse } from 'next/server'
import { loadData, saveData } from '@/lib/sme-store'
import { smeFormSchema } from '@/lib/validations/sme-schema'
import type { SME } from '@/lib/types'

export async function GET() {
  const data = await loadData()
  return NextResponse.json(data.roster)
}

export async function POST(request: Request) {
  const body = await request.json()
  const parsed = smeFormSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  const data = await loadData()
  const now = new Date().toISOString()

  const newSME: SME = {
    id: crypto.randomUUID(),
    ...parsed.data,
    createdAt: now,
    updatedAt: now,
  }

  data.roster.push(newSME)
  await saveData(data)

  return NextResponse.json(newSME, { status: 201 })
}
