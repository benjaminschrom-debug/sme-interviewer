import { NextResponse } from 'next/server'
import { promises as fs } from 'fs'
import path from 'path'
import { loadData, saveData } from '@/lib/sme-store'
import type { UploadedDocument } from '@/lib/types'

const UPLOADS_DIR = path.join(process.cwd(), 'uploads')

export async function POST(request: Request) {
  const formData = await request.formData()
  const file = formData.get('file') as File | null
  const smeId = formData.get('smeId') as string | null
  const questionIdsRaw = formData.get('questionIds') as string | null

  if (!file || !smeId || !questionIdsRaw) {
    return NextResponse.json(
      { error: 'file, smeId, and questionIds are required' },
      { status: 400 }
    )
  }

  let questionIds: string[]
  try {
    questionIds = JSON.parse(questionIdsRaw)
  } catch {
    return NextResponse.json(
      { error: 'questionIds must be a JSON array of strings' },
      { status: 400 }
    )
  }

  // Ensure uploads directory exists
  await fs.mkdir(UPLOADS_DIR, { recursive: true })

  const docId = crypto.randomUUID()
  const ext = path.extname(file.name)
  const savedFileName = `${docId}${ext}`
  const savedPath = path.join(UPLOADS_DIR, savedFileName)

  const buffer = Buffer.from(await file.arrayBuffer())
  await fs.writeFile(savedPath, buffer)

  const doc: UploadedDocument = {
    id: docId,
    smeId,
    fileName: file.name,
    fileType: ext.replace('.', ''),
    fileSizeBytes: buffer.length,
    uploadedAt: new Date().toISOString(),
    questionIds,
    extractedAnswers: [],
    status: 'processing',
  }

  const data = await loadData()
  data.documents.push(doc)
  await saveData(data)

  return NextResponse.json(doc, { status: 201 })
}
