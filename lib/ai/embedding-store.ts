import { promises as fs } from 'fs'
import path from 'path'
import { generateEmbedding } from './embeddings'
import type { SME, ExpertiseEmbedding } from '@/lib/types'

const EMBEDDINGS_FILE = path.join(process.cwd(), 'sme-embeddings.json')

let cache: ExpertiseEmbedding[] | null = null

function buildProfileText(sme: SME): string {
  return [
    `Name: ${sme.name}`,
    `Role: ${sme.role}`,
    `Expertise: ${sme.expertiseDescription}`,
    `Domains: ${sme.expertiseDomains.join(', ')}`,
  ].join('. ')
}

async function loadEmbeddings(): Promise<ExpertiseEmbedding[]> {
  if (cache) return cache
  try {
    const raw = await fs.readFile(EMBEDDINGS_FILE, 'utf-8')
    cache = JSON.parse(raw) as ExpertiseEmbedding[]
    return cache
  } catch {
    cache = []
    return cache
  }
}

async function saveEmbeddings(embeddings: ExpertiseEmbedding[]): Promise<void> {
  cache = embeddings
  await fs.writeFile(EMBEDDINGS_FILE, JSON.stringify(embeddings, null, 2), 'utf-8')
}

export async function getOrCreateEmbeddings(
  roster: SME[]
): Promise<ExpertiseEmbedding[]> {
  const existing = await loadEmbeddings()
  const existingMap = new Map(existing.map((e) => [e.smeId, e]))

  const cached: ExpertiseEmbedding[] = []
  const toEmbed: { sme: SME; text: string }[] = []

  for (const sme of roster) {
    const text = buildProfileText(sme)
    const entry = existingMap.get(sme.id)
    // Re-embed if text changed or no cached embedding
    if (entry && entry.text === text) {
      cached.push(entry)
    } else {
      toEmbed.push({ sme, text })
    }
  }

  if (toEmbed.length === 0) return cached

  // Generate all missing embeddings in parallel instead of sequentially
  const newEmbeddings = await Promise.all(
    toEmbed.map(async ({ sme, text }) => {
      const embedding = await generateEmbedding(text)
      return { smeId: sme.id, text, embedding } as ExpertiseEmbedding
    })
  )

  const result = [...cached, ...newEmbeddings]
  await saveEmbeddings(result)
  return result
}

export async function invalidateEmbedding(smeId: string): Promise<void> {
  const embeddings = await loadEmbeddings()
  const filtered = embeddings.filter((e) => e.smeId !== smeId)
  await saveEmbeddings(filtered)
}

export async function regenerateAllEmbeddings(
  roster: SME[]
): Promise<ExpertiseEmbedding[]> {
  // Generate all embeddings in parallel instead of sequentially
  const result = await Promise.all(
    roster.map(async (sme) => {
      const text = buildProfileText(sme)
      const embedding = await generateEmbedding(text)
      return { smeId: sme.id, text, embedding } as ExpertiseEmbedding
    })
  )
  await saveEmbeddings(result)
  return result
}
