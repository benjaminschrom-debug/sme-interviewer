'use client'

import { useState } from 'react'
import {
  FileText,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Clock,
  File,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import type {
  UploadedDocument,
  ClarificationQuestion,
  ClarificationAnswer,
  SME,
} from '@/lib/types'

type DocumentRepositoryProps = {
  documents: UploadedDocument[]
  questions: ClarificationQuestion[]
  roster: SME[]
  answers: ClarificationAnswer[]
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function getStatusConfig(status: string) {
  switch (status) {
    case 'processed':
      return {
        label: 'Processed',
        icon: CheckCircle2,
        className:
          'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
      }
    case 'failed':
      return {
        label: 'Failed',
        icon: XCircle,
        className:
          'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
      }
    case 'processing':
    default:
      return {
        label: 'Processing',
        icon: Clock,
        className:
          'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
      }
  }
}

export function DocumentRepository({
  documents,
  questions,
  roster,
  answers,
}: DocumentRepositoryProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const questionMap = new Map(questions.map((q) => [q.id, q]))

  // Count accepted answers from documents
  const docAnswerCounts = new Map<string, number>()
  for (const a of answers) {
    if (a.sourceDocumentId) {
      docAnswerCounts.set(
        a.sourceDocumentId,
        (docAnswerCounts.get(a.sourceDocumentId) || 0) + 1
      )
    }
  }

  if (documents.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <div className="text-center space-y-2">
          <File className="h-8 w-8 mx-auto opacity-50" />
          <p className="text-sm">No documents uploaded yet.</p>
          <p className="text-xs">
            Upload documents as answers to questions in the SME Inbox.
          </p>
        </div>
      </div>
    )
  }

  // Sort newest first
  const sorted = [...documents].sort(
    (a, b) =>
      new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
  )

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b px-6 py-3">
        <h3 className="text-sm font-semibold">
          Document Repository ({documents.length} document
          {documents.length !== 1 ? 's' : ''})
        </h3>
      </div>

      <ScrollArea className="h-0 flex-1">
        <div className="space-y-3 p-6">
          {sorted.map((doc) => {
            const sme = roster.find((s) => s.id === doc.smeId)
            const statusConfig = getStatusConfig(doc.status)
            const StatusIcon = statusConfig.icon
            const isExpanded = expandedIds.has(doc.id)
            const acceptedCount = docAnswerCounts.get(doc.id) || 0
            const extractedTotal = doc.extractedAnswers.length
            const acceptedExtracted = doc.extractedAnswers.filter(
              (ea) => ea.accepted
            ).length

            return (
              <Card key={doc.id}>
                <CardContent className="p-4">
                  {/* Header */}
                  <div
                    className="flex items-start gap-3 cursor-pointer"
                    onClick={() => toggleExpand(doc.id)}
                  >
                    <div className="mt-0.5">
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                    <FileText className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium truncate">
                          {doc.fileName}
                        </p>
                        <Badge
                          variant="outline"
                          className={`text-[10px] px-1.5 py-0 ${statusConfig.className}`}
                        >
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {statusConfig.label}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                        {sme && <span>Uploaded by: {sme.name}</span>}
                        <span>
                          {new Date(doc.uploadedAt).toLocaleDateString()}
                        </span>
                        <span>{formatFileSize(doc.fileSizeBytes)}</span>
                        <span>
                          {doc.questionIds.length} question
                          {doc.questionIds.length !== 1 ? 's' : ''}
                        </span>
                        {acceptedCount > 0 && (
                          <Badge
                            variant="secondary"
                            className="text-[10px] px-1.5 py-0"
                          >
                            {acceptedCount} answer
                            {acceptedCount !== 1 ? 's' : ''} submitted
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Expanded detail */}
                  {isExpanded && (
                    <div className="mt-4 ml-9 space-y-3">
                      {/* Linked questions */}
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-muted-foreground">
                          Linked Questions:
                        </p>
                        <ul className="space-y-1">
                          {doc.questionIds.map((qId) => {
                            const q = questionMap.get(qId)
                            return (
                              <li
                                key={qId}
                                className="text-xs flex items-start gap-1.5"
                              >
                                <span className="text-muted-foreground mt-0.5">
                                  &#8226;
                                </span>
                                <span>
                                  {q?.questionText || qId}
                                </span>
                              </li>
                            )
                          })}
                        </ul>
                      </div>

                      {/* Extracted answers */}
                      {extractedTotal > 0 && (
                        <div className="space-y-2">
                          <p className="text-xs font-medium text-muted-foreground">
                            Extracted Answers ({acceptedExtracted}/
                            {extractedTotal} accepted):
                          </p>
                          {doc.extractedAnswers.map((ea) => {
                            const q = questionMap.get(ea.questionId)
                            return (
                              <div
                                key={ea.questionId}
                                className="rounded-md border p-2 space-y-1"
                              >
                                <div className="flex items-center justify-between">
                                  <p className="text-xs font-medium truncate flex-1">
                                    {q?.questionText || ea.questionId}
                                  </p>
                                  <div className="flex items-center gap-2">
                                    <Badge
                                      variant="outline"
                                      className="text-[10px] px-1.5 py-0"
                                    >
                                      {ea.confidence}% confidence
                                    </Badge>
                                    {ea.accepted ? (
                                      <Badge className="bg-green-100 text-green-700 text-[10px] px-1.5 py-0">
                                        Accepted
                                      </Badge>
                                    ) : (
                                      <Badge
                                        variant="secondary"
                                        className="text-[10px] px-1.5 py-0"
                                      >
                                        Not accepted
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                                <p className="text-xs text-muted-foreground line-clamp-2">
                                  {ea.proposedAnswer}
                                </p>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      </ScrollArea>
    </div>
  )
}
