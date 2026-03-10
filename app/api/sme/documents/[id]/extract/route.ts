import { NextResponse } from 'next/server'
import { promises as fs } from 'fs'
import { execFileSync } from 'child_process'
import path from 'path'
import { loadData, saveData } from '@/lib/sme-store'

const UPLOADS_DIR = path.join(process.cwd(), 'uploads')
const PDF_EXTRACT_SCRIPT = path.join(process.cwd(), 'lib', 'pdf-extract.cjs')

/** Extract plain text from a file based on its extension. */
async function extractTextFromFile(filePath: string, ext: string): Promise<string> {
  const extLower = ext.toLowerCase()

  if (extLower === '.pdf') {
    // Run PDF extraction in a child process to bypass Turbopack's bundling
    // of pdf-parse, which fails trying to resolve a web-worker file.
    const text = execFileSync('node', [PDF_EXTRACT_SCRIPT, filePath], {
      encoding: 'utf-8',
      maxBuffer: 10 * 1024 * 1024,
      timeout: 30000,
    })
    return text
  }

  const buffer = await fs.readFile(filePath)

  if (extLower === '.docx') {
    const mammoth = await import('mammoth')
    const result = await mammoth.extractRawText({ buffer })
    return result.value
  }

  // .txt, .md, and anything else — read as UTF-8 text
  return buffer.toString('utf-8')
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const data = await loadData()
  const docIndex = data.documents.findIndex((d) => d.id === id)

  if (docIndex === -1) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 })
  }

  const doc = data.documents[docIndex]
  const ext = path.extname(doc.fileName)
  const filePath = path.join(UPLOADS_DIR, `${doc.id}${ext}`)

  let fileContent: string
  try {
    fileContent = await extractTextFromFile(filePath, ext)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[extract] Failed to read/parse file:', message)
    data.documents[docIndex].status = 'failed'
    await saveData(data)
    return NextResponse.json(
      { error: 'Failed to read uploaded file', details: message },
      { status: 500 }
    )
  }

  // Get the questions this document is associated with
  const questions = data.questions.filter((q) =>
    doc.questionIds.includes(q.id)
  )

  try {
    const { extractAnswersFromDocument } = await import(
      '@/lib/ai/document-extractor'
    )
    const extractedAnswers = await extractAnswersFromDocument(
      fileContent,
      questions
    )

    data.documents[docIndex].extractedAnswers = extractedAnswers
    data.documents[docIndex].status = 'processed'
    await saveData(data)

    return NextResponse.json({
      documentId: doc.id,
      extractedAnswers,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[extract] Error in AI extraction:', message)
    data.documents[docIndex].status = 'failed'
    await saveData(data)
    return NextResponse.json(
      { error: 'AI extraction not yet configured or failed', details: message },
      { status: 500 }
    )
  }
}
