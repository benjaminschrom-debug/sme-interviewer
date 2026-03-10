import { promises as fs } from 'fs'
import path from 'path'
import type { BragSheetData } from '@/lib/types'

export function generateBragSheetMarkdown(data: BragSheetData): string {
  const qualityLabel = (score: number) => {
    if (score >= 2.5) return 'Excellent'
    if (score >= 1.5) return 'Good'
    return 'Developing'
  }

  const lines: string[] = [
    `# Performance Report: ${data.smeName}`,
    `**Role:** ${data.smeRole}`,
    `**Period:** ${data.period.from} to ${data.period.to}`,
    '',
    '## Key Metrics',
    '',
    '| Metric | Value |',
    '|--------|-------|',
    `| Questions Answered | ${data.metrics.questionsAnswered} |`,
    `| Unique Modules Helped | ${data.metrics.uniqueModulesHelped} |`,
    `| Expertise Domains | ${data.metrics.uniqueDomainsHelped.join(', ')} |`,
    `| Avg Quality Score | ${data.metrics.averageQualityScore.toFixed(1)}/3 (${qualityLabel(data.metrics.averageQualityScore)}) |`,
    `| Est. Hours Saved | ~${data.metrics.estimatedHoursSaved}h |`,
    `| Referrals Received | ${data.metrics.referralsReceived} |`,
    `| Helpful Votes | ${data.metrics.helpfulVotes} |`,
    `| Documents Uploaded | ${data.metrics.documentsUploaded} |`,
    '',
    '## Quality Distribution',
    '',
    `- Very Detailed: ${data.metrics.veryDetailedCount}`,
    `- Detailed: ${data.metrics.detailedCount}`,
    `- Needs Clarification: ${data.metrics.needsClarificationCount}`,
    '',
    '## Impact Summary',
    '',
    data.impactSummary,
    '',
  ]

  if (data.topAnswers.length > 0) {
    lines.push('## Top Answers', '')
    for (const answer of data.topAnswers) {
      lines.push(`- **[${answer.module}]** ${answer.questionText} _(${answer.quality})_`)
    }
    lines.push('')
  }

  lines.push('---', `_Generated on ${new Date().toISOString().split('T')[0]}_`)

  return lines.join('\n')
}

export async function writeBragSheetFile(data: BragSheetData): Promise<string> {
  const markdown = generateBragSheetMarkdown(data)
  const fileName = `brag-sheet-${data.smeId}-${data.period.from}-${data.period.to}.md`
  const filePath = path.join(process.cwd(), fileName)
  await fs.writeFile(filePath, markdown, 'utf-8')
  return filePath
}
