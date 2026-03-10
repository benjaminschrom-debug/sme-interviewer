import { createOpenAI } from '@ai-sdk/openai'
import { embed } from 'ai'
import { readFileSync } from 'fs'
import { join } from 'path'
import type { ExpertiseEmbedding } from '@/lib/types'

/** Read the OpenAI key directly from .env.local to bypass Turbopack env inlining. */
function getOpenAIKey(): string | undefined {
  for (const file of ['.env.local', '.env']) {
    try {
      const content = readFileSync(join(process.cwd(), file), 'utf-8')
      for (const line of content.split('\n')) {
        const trimmed = line.trim()
        if (!trimmed || trimmed.startsWith('#')) continue
        const eqIndex = trimmed.indexOf('=')
        if (eqIndex === -1) continue
        const key = trimmed.slice(0, eqIndex).trim()
        if (key !== 'OPENAI_API_KEY') continue
        let value = trimmed.slice(eqIndex + 1).trim()
        if ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))) {
          value = value.slice(1, -1)
        }
        if (value) return value
      }
    } catch {
      // File doesn't exist, skip
    }
  }
  return process.env['OPENAI_API_KEY'] || undefined
}

export async function generateEmbedding(text: string): Promise<number[]> {
  const apiKey = getOpenAIKey()
  if (!apiKey) throw new Error('OPENAI_API_KEY is not configured — embeddings unavailable')
  const openai = createOpenAI({ apiKey })
  const { embedding } = await embed({
    model: openai.embedding('text-embedding-3-small'),
    value: text,
  })
  return embedding
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0
  let dot = 0
  let normA = 0
  let normB = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB)
  return denom === 0 ? 0 : dot / denom
}

export function findTopMatches(
  queryEmbedding: number[],
  storedEmbeddings: ExpertiseEmbedding[],
  topK: number = 5
): { smeId: string; score: number }[] {
  const scored = storedEmbeddings.map((e) => ({
    smeId: e.smeId,
    score: cosineSimilarity(queryEmbedding, e.embedding),
  }))
  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, topK)
}
