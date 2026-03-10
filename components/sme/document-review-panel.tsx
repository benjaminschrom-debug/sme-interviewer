'use client'

import { useState } from 'react'
import { Check, X, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Progress } from '@/components/ui/progress'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import type { DocumentExtractedAnswer, ClarificationQuestion } from '@/lib/types'

type DocumentReviewPanelProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  extractedAnswers: DocumentExtractedAnswer[]
  questions: ClarificationQuestion[]
  smeId: string
  documentId: string
  onSubmitAnswers: (
    accepted: {
      questionId: string
      answerText: string
      originalProposedAnswer: string
    }[]
  ) => Promise<void>
}

export function DocumentReviewPanel({
  open,
  onOpenChange,
  extractedAnswers,
  questions,
  smeId,
  documentId,
  onSubmitAnswers,
}: DocumentReviewPanelProps) {
  const [editedAnswers, setEditedAnswers] = useState<
    Map<string, { text: string; accepted: boolean }>
  >(() => {
    const map = new Map()
    extractedAnswers.forEach((ea) => {
      map.set(ea.questionId, { text: ea.proposedAnswer, accepted: false })
    })
    return map
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const questionMap = new Map(questions.map((q) => [q.id, q]))

  const handleAccept = (questionId: string) => {
    setEditedAnswers((prev) => {
      const newMap = new Map(prev)
      const current = newMap.get(questionId)
      if (current) {
        newMap.set(questionId, { ...current, accepted: true })
      }
      return newMap
    })
  }

  const handleReject = (questionId: string) => {
    setEditedAnswers((prev) => {
      const newMap = new Map(prev)
      const current = newMap.get(questionId)
      if (current) {
        newMap.set(questionId, { ...current, accepted: false })
      }
      return newMap
    })
  }

  const handleEditText = (questionId: string, text: string) => {
    setEditedAnswers((prev) => {
      const newMap = new Map(prev)
      const current = newMap.get(questionId)
      if (current) {
        newMap.set(questionId, { ...current, text })
      }
      return newMap
    })
  }

  const acceptedCount = Array.from(editedAnswers.values()).filter(
    (v) => v.accepted
  ).length

  const handleSubmit = async () => {
    const accepted: {
      questionId: string
      answerText: string
      originalProposedAnswer: string
    }[] = []

    for (const [questionId, entry] of editedAnswers) {
      if (entry.accepted) {
        const original = extractedAnswers.find((ea) => ea.questionId === questionId)
        accepted.push({
          questionId,
          answerText: entry.text,
          originalProposedAnswer: original?.proposedAnswer || '',
        })
      }
    }

    setIsSubmitting(true)
    await onSubmitAnswers(accepted)
    setIsSubmitting(false)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh]">
        <DialogHeader>
          <DialogTitle>Review Extracted Answers</DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh]">
          <div className="space-y-4 pr-4">
            {extractedAnswers.map((ea) => {
              const question = questionMap.get(ea.questionId)
              const edited = editedAnswers.get(ea.questionId)

              return (
                <Card key={ea.questionId}>
                  <CardContent className="p-4 space-y-3">
                    {/* Question */}
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">
                        Question:
                      </p>
                      <p className="text-sm font-medium">
                        {question?.questionText || ea.questionId}
                      </p>
                    </div>

                    {/* Confidence */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        Confidence:
                      </span>
                      <Progress value={ea.confidence} className="h-2 w-24" />
                      <span className="text-xs font-medium">{ea.confidence}%</span>
                    </div>

                    {/* Relevant excerpt */}
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">
                        Relevant excerpt from document:
                      </p>
                      <blockquote className="mt-1 border-l-2 pl-3 text-xs text-muted-foreground italic">
                        {ea.relevantExcerpt}
                      </blockquote>
                    </div>

                    {/* Editable proposed answer */}
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">
                        Proposed answer (editable):
                      </p>
                      <Textarea
                        value={edited?.text || ea.proposedAnswer}
                        onChange={(e) =>
                          handleEditText(ea.questionId, e.target.value)
                        }
                        className="mt-1 min-h-[60px] text-sm"
                      />
                    </div>

                    {/* Accept/Reject */}
                    <div className="flex items-center justify-between">
                      {edited?.accepted ? (
                        <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                          Accepted
                        </Badge>
                      ) : (
                        <Badge variant="secondary">Not accepted</Badge>
                      )}
                      <div className="flex gap-2">
                        <Button
                          variant={edited?.accepted ? 'default' : 'outline'}
                          size="sm"
                          className="gap-1"
                          onClick={() => handleAccept(ea.questionId)}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Accept
                        </Button>
                        <Button
                          variant={!edited?.accepted ? 'destructive' : 'outline'}
                          size="sm"
                          className="gap-1"
                          onClick={() => handleReject(ea.questionId)}
                        >
                          <X className="h-3.5 w-3.5" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </ScrollArea>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={acceptedCount === 0 || isSubmitting}
            className="gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              `Submit ${acceptedCount} Accepted Answer${acceptedCount !== 1 ? 's' : ''}`
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
