'use client'

import { FileText } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { AnswerQualityBadge } from './answer-quality-badge'
import type {
  ClarificationAnswer,
  SME,
  UploadedDocument,
} from '@/lib/types'

type AnswerThreadProps = {
  answers: ClarificationAnswer[]
  roster: SME[]
  documents: UploadedDocument[]
  onEvaluateQuality?: (answerId: string) => void
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

function getAvatarColor(id: string): string {
  const colors = [
    'bg-blue-500',
    'bg-green-500',
    'bg-purple-500',
    'bg-orange-500',
    'bg-pink-500',
    'bg-teal-500',
    'bg-indigo-500',
    'bg-rose-500',
  ]
  let hash = 0
  for (const c of id) hash = ((hash << 5) - hash + c.charCodeAt(0)) | 0
  return colors[Math.abs(hash) % colors.length]
}

function timeAgo(dateStr: string): string {
  const seconds = Math.floor(
    (Date.now() - new Date(dateStr).getTime()) / 1000
  )
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString()
}

function getSourceLabel(source: string): { label: string; className: string } {
  switch (source) {
    case 'direct-input':
      return { label: 'Direct', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300' }
    case 'document-upload':
      return { label: 'Document', className: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300' }
    case 'voice-interview':
      return { label: 'Voice', className: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' }
    default:
      return { label: source, className: '' }
  }
}

export function AnswerThread({
  answers,
  roster,
  documents,
  onEvaluateQuality,
}: AnswerThreadProps) {
  if (answers.length === 0) return null

  // Sort by time ascending (oldest first, like a conversation)
  const sorted = [...answers].sort(
    (a, b) => new Date(a.answeredAt).getTime() - new Date(b.answeredAt).getTime()
  )

  return (
    <div className="space-y-0">
      <p className="text-xs font-medium text-muted-foreground mb-2">
        {sorted.length} answer{sorted.length !== 1 ? 's' : ''}
      </p>
      <div className="space-y-3">
        {sorted.map((a, index) => {
          const sme = roster.find((s) => s.id === a.smeId)
          const smeName = sme?.name || 'Unknown Expert'
          const sourceInfo = getSourceLabel(a.source)
          const doc = a.sourceDocumentId
            ? documents.find((d) => d.id === a.sourceDocumentId)
            : null

          return (
            <div key={a.id} className="flex gap-3">
              {/* Avatar */}
              <div className="flex flex-col items-center">
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white ${getAvatarColor(a.smeId)}`}
                >
                  {getInitials(smeName)}
                </div>
                {index < sorted.length - 1 && (
                  <div className="w-px flex-1 bg-border mt-1" />
                )}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0 pb-3">
                {/* Header */}
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="text-sm font-medium">{smeName}</span>
                  <span className="text-xs text-muted-foreground">
                    {timeAgo(a.answeredAt)}
                  </span>
                  <Badge
                    variant="outline"
                    className={`text-[10px] px-1.5 py-0 ${sourceInfo.className}`}
                  >
                    {sourceInfo.label}
                  </Badge>
                  {a.confidence && (
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                      {a.confidence}
                    </Badge>
                  )}
                  {a.quality && (
                    <AnswerQualityBadge
                      quality={a.quality}
                      reasoning={a.qualityReasoning}
                      onReEvaluate={
                        onEvaluateQuality
                          ? () => onEvaluateQuality(a.id)
                          : undefined
                      }
                    />
                  )}
                </div>

                {/* Answer text */}
                <p className="text-sm text-foreground/90 whitespace-pre-wrap">
                  {a.answerText}
                </p>

                {/* Document reference */}
                {doc && (
                  <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <FileText className="h-3 w-3" />
                    <span>
                      Extracted from: {doc.fileName}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
