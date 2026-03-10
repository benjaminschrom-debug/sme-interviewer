import { promises as fs } from 'fs'
import path from 'path'
import type { SMEStoreData } from './types'

const DATA_FILE = path.join(process.cwd(), 'sme-data.json')

const DEFAULT_DATA: SMEStoreData = {
  version: 2,
  roster: [],
  questions: [],
  answers: [],
  documents: [],
  referrals: [],
  interactionLogs: [],
}

export async function loadData(): Promise<SMEStoreData> {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf-8')
    const data = JSON.parse(raw) as SMEStoreData
    // Defensive migration for v1 → v2
    if (!data.referrals) data.referrals = []
    if (!data.interactionLogs) data.interactionLogs = []
    return data
  } catch {
    return { ...DEFAULT_DATA }
  }
}

export async function saveData(data: SMEStoreData): Promise<void> {
  await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8')
}
