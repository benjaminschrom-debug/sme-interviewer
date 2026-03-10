import { NextResponse } from 'next/server'
import { loadData, saveData } from '@/lib/sme-store'
import { promises as fs } from 'fs'
import path from 'path'

const UPLOADS_DIR = path.join(process.cwd(), 'uploads')

export async function POST() {
  const data = await loadData()

  // Keep questions but reset their statuses; clear roster and answers
  const questions = data.questions.map((q) => ({
    ...q,
    status: 'sent' as const,
    assignedSmeId: undefined, // clear assignments since roster is being wiped
  }))

  // Clear roster, answers, documents, referrals, and interactions
  await saveData({
    ...data,
    roster: [],
    questions,
    answers: [],
    documents: [],
    referrals: [],
    interactionLogs: [],
  })

  // Clean up uploaded files
  try {
    const files = await fs.readdir(UPLOADS_DIR)
    await Promise.all(
      files.map((f) => fs.unlink(path.join(UPLOADS_DIR, f)).catch(() => {}))
    )
  } catch {
    // uploads dir may not exist yet — that's fine
  }

  return NextResponse.json({ success: true })
}
