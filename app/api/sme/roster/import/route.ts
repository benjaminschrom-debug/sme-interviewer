import { NextResponse } from 'next/server'
import * as XLSX from 'xlsx'
import { loadData, saveData } from '@/lib/sme-store'
import { smeFormSchema } from '@/lib/validations/sme-schema'
import type { SME } from '@/lib/types'

// Column name aliases — case-insensitive, supports common variations
const COL_MAP: Record<string, string> = {
  name: 'name',
  'full name': 'name',
  fullname: 'name',
  email: 'email',
  'email address': 'email',
  role: 'role',
  title: 'role',
  'job title': 'role',
  expertisedescription: 'expertiseDescription',
  'expertise description': 'expertiseDescription',
  description: 'expertiseDescription',
  expertisedomains: 'expertiseDomains',
  'expertise domains': 'expertiseDomains',
  domains: 'expertiseDomains',
  expertise: 'expertiseDomains',
  preferredchannel: 'preferredChannel',
  'preferred channel': 'preferredChannel',
  channel: 'preferredChannel',
  slackusername: 'slackUsername',
  'slack username': 'slackUsername',
  slack: 'slackUsername',
  teamsusername: 'teamsUsername',
  'teams username': 'teamsUsername',
  teams: 'teamsUsername',
  phone: 'phone',
  'phone number': 'phone',
}

function normalizeKey(raw: string): string {
  return COL_MAP[raw.trim().toLowerCase()] ?? raw.trim()
}

export type ImportRowResult = {
  row: number
  success: boolean
  name?: string
  sme?: SME
  errors?: string[]
}

export async function POST(request: Request) {
  const formData = await request.formData()
  const file = formData.get('file') as File | null

  if (!file) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 })
  }

  const ext = file.name.split('.').pop()?.toLowerCase()
  if (!ext || !['xls', 'xlsx', 'csv'].includes(ext)) {
    return NextResponse.json(
      { error: 'Unsupported file type. Please upload .xls, .xlsx, or .csv' },
      { status: 400 }
    )
  }

  // Parse the workbook
  const buffer = Buffer.from(await file.arrayBuffer())
  const workbook = XLSX.read(buffer, { type: 'buffer' })
  const sheetName = workbook.SheetNames[0]
  const sheet = workbook.Sheets[sheetName]
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
  })

  if (rows.length === 0) {
    return NextResponse.json({ error: 'Spreadsheet is empty' }, { status: 400 })
  }

  const data = await loadData()
  const now = new Date().toISOString()
  const results: ImportRowResult[] = []

  for (let i = 0; i < rows.length; i++) {
    const rawRow = rows[i]
    // Normalize column names
    const normalized: Record<string, unknown> = {}
    for (const [key, val] of Object.entries(rawRow)) {
      normalized[normalizeKey(key)] = val
    }

    // Parse expertiseDomains from comma-separated string
    const domainsRaw = normalized['expertiseDomains']
    if (typeof domainsRaw === 'string' && domainsRaw.trim()) {
      normalized['expertiseDomains'] = domainsRaw
        .split(',')
        .map((d: string) => d.trim().toLowerCase())
        .filter(Boolean)
    } else if (!Array.isArray(domainsRaw)) {
      normalized['expertiseDomains'] = []
    }

    // Normalize preferredChannel to lowercase
    if (typeof normalized['preferredChannel'] === 'string') {
      normalized['preferredChannel'] = normalized['preferredChannel'].trim().toLowerCase()
    }

    // Trim string fields
    for (const field of ['name', 'email', 'role', 'expertiseDescription', 'slackUsername', 'teamsUsername', 'phone']) {
      if (typeof normalized[field] === 'string') {
        normalized[field] = (normalized[field] as string).trim()
      }
    }

    // Strip empty optional fields so Zod's optional() works correctly
    for (const field of ['slackUsername', 'teamsUsername', 'phone']) {
      if (normalized[field] === '' || normalized[field] === undefined) {
        delete normalized[field]
      }
    }

    const parsed = smeFormSchema.safeParse(normalized)
    if (!parsed.success) {
      const errors = parsed.error.errors.map((e) => `${e.path.join('.')}: ${e.message}`)
      results.push({ row: i + 2, success: false, name: String(normalized['name'] ?? ''), errors })
      continue
    }

    const newSME: SME = {
      id: crypto.randomUUID(),
      ...parsed.data,
      createdAt: now,
      updatedAt: now,
    }

    data.roster.push(newSME)
    results.push({ row: i + 2, success: true, name: parsed.data.name, sme: newSME })
  }

  const succeeded = results.filter((r) => r.success)
  if (succeeded.length > 0) {
    await saveData(data)
  }

  return NextResponse.json({
    imported: succeeded.length,
    failed: results.length - succeeded.length,
    results,
  })
}
