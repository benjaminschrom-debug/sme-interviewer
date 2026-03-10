'use client'

import { useState, useMemo } from 'react'
import {
  Send,
  CheckCircle2,
  MessageSquare,
  Inbox,
  Mic,
  Paperclip,
  UserPlus,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ChannelStatusBadge } from './channel-status-badge'
import { AnswerThread } from './answer-thread'
import { VoiceInterviewDialog } from './voice-interview-dialog'
import { DocumentUploadDialog } from './document-upload-dialog'
import { DocumentReviewPanel } from './document-review-panel'
import { QuickRegisterDialog } from './quick-register-dialog'
import type {
  SME,
  ClarificationQuestion,
  ClarificationAnswer,
  UploadedDocument,
  DocumentExtractedAnswer,
} from '@/lib/types'
import type { SMEFormValues } from '@/lib/validations/sme-schema'

type SMEInboxProps = {
  roster: SME[]
  questions: ClarificationQuestion[]
  answers: ClarificationAnswer[]
  documents: UploadedDocument[]
  onSubmitAnswer: (params: {
    questionId: string
    smeId: string
    answerText: string
    confidence?: string
    followUpNeeded?: boolean
    channelUsed?: string
    source?: string
    sourceDocumentId?: string
    originalProposedAnswer?: string
  }) => Promise<ClarificationAnswer | null>
  onEvaluateQuality?: (answerId: string) => void
  onGenerateFollowUp?: (
    question: string,
    answer: string
  ) => Promise<{ followUp: string; reasoning: string } | null>
  onUploadDocument?: (params: {
    file: File
    smeId: string
    questionIds: string[]
  }) => Promise<{ id: string } | null>
  onExtractAnswers?: (
    documentId: string
  ) => Promise<DocumentExtractedAnswer[] | null>
  onRegisterSME?: (values: SMEFormValues) => Promise<SME | null>
}

export function SMEInbox({
  roster,
  questions,
  answers,
  documents,
  onSubmitAnswer,
  onEvaluateQuality,
  onGenerateFollowUp,
  onUploadDocument,
  onExtractAnswers,
  onRegisterSME,
}: SMEInboxProps) {
  // View mode
  const [viewMode, setViewMode] = useState<'all-questions' | 'my-questions'>(
    'all-questions'
  )
  const [selectedSmeId, setSelectedSmeId] = useState<string | null>(null)

  // Identity for answering
  const [currentUserSmeId, setCurrentUserSmeId] = useState<string | null>(null)
  const [showQuickRegister, setShowQuickRegister] = useState(false)

  // Answer form state
  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>({})
  const [confidences, setConfidences] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState<Record<string, boolean>>({})
  const [justAnswered, setJustAnswered] = useState<Set<string>>(new Set())

  // AI Interview
  const [showInterview, setShowInterview] = useState(false)

  // Document upload per-question
  const [uploadingForQuestion, setUploadingForQuestion] = useState<
    string | null
  >(null)
  const [reviewingDocument, setReviewingDocument] = useState<{
    documentId: string
    questionId: string
    extractedAnswers: DocumentExtractedAnswer[]
  } | null>(null)

  // Answer map for display
  const answerMap = useMemo(() => {
    const map = new Map<string, ClarificationAnswer[]>()
    for (const a of answers) {
      const existing = map.get(a.questionId) || []
      existing.push(a)
      map.set(a.questionId, existing)
    }
    return map
  }, [answers])

  const handleInterviewComplete = async (
    interviewAnswers: Omit<
      ClarificationAnswer,
      'id' | 'quality' | 'qualityReasoning'
    >[]
  ) => {
    for (const answer of interviewAnswers) {
      const result = await onSubmitAnswer({
        questionId: answer.questionId,
        smeId: answer.smeId,
        answerText: answer.answerText,
        confidence: 'mostly-sure',
        source: answer.source || 'voice-interview',
        channelUsed: answer.channelUsed || 'voice',
      })

      if (result) {
        setJustAnswered((prev) => new Set(prev).add(answer.questionId))
        if (onEvaluateQuality) {
          setTimeout(() => onEvaluateQuality(result.id), 500)
        }
      }
    }
    setShowInterview(false)
  }

  // SMEs that have at least one assigned question
  const smesWithQuestions = useMemo(() => {
    const smeIds = new Set(
      questions.filter((q) => q.assignedSmeId).map((q) => q.assignedSmeId!)
    )
    return roster.filter((s) => smeIds.has(s.id))
  }, [roster, questions])

  // Auto-select first SME with questions (for My Questions mode)
  const activeSmeId = selectedSmeId || smesWithQuestions[0]?.id || null
  const activeSME = roster.find((s) => s.id === activeSmeId)

  // Questions to display based on view mode
  const displayedQuestions = useMemo(() => {
    if (viewMode === 'all-questions') {
      // Show all questions that have been sent/pending/answered
      return questions.filter(
        (q) =>
          q.status === 'sent' ||
          q.status === 'pending' ||
          q.status === 'answered'
      )
    }
    if (!activeSmeId) return []
    return questions.filter((q) => q.assignedSmeId === activeSmeId)
  }, [questions, viewMode, activeSmeId])

  // Split: unanswered vs has-answers (not by status, by actual answers)
  const unansweredQuestions = displayedQuestions.filter(
    (q) => !answerMap.has(q.id) || answerMap.get(q.id)!.length === 0
  )
  const answeredQuestions = displayedQuestions.filter(
    (q) => answerMap.has(q.id) && answerMap.get(q.id)!.length > 0
  )

  // Effective SME ID for submitting answers
  const effectiveSmeId =
    viewMode === 'all-questions' ? currentUserSmeId : activeSmeId

  const handleSubmit = async (questionId: string) => {
    const text = answerDrafts[questionId]?.trim()
    if (!text || !effectiveSmeId) return

    setSubmitting((prev) => ({ ...prev, [questionId]: true }))

    const result = await onSubmitAnswer({
      questionId,
      smeId: effectiveSmeId,
      answerText: text,
      confidence: confidences[questionId] || 'mostly-sure',
      source: 'direct-input',
      channelUsed: 'email',
    })

    setSubmitting((prev) => ({ ...prev, [questionId]: false }))

    if (result) {
      setAnswerDrafts((prev) => {
        const next = { ...prev }
        delete next[questionId]
        return next
      })
      setConfidences((prev) => {
        const next = { ...prev }
        delete next[questionId]
        return next
      })
      setJustAnswered((prev) => new Set(prev).add(questionId))

      if (onEvaluateQuality) {
        setTimeout(() => onEvaluateQuality(result.id), 500)
      }
    }
  }

  const handleDocumentExtractComplete = (
    docId: string,
    extractedAnswers: DocumentExtractedAnswer[]
  ) => {
    const questionId = uploadingForQuestion
    if (!questionId) return
    setReviewingDocument({
      documentId: docId,
      questionId,
      extractedAnswers,
    })
    // Note: uploadingForQuestion is cleared by the dialog's onOpenChange(false)
    // which fires after this callback, so we don't null it here to avoid
    // unmounting the dialog mid-execution.
  }

  const handleDocumentAnswerSubmit = async (
    accepted: {
      questionId: string
      answerText: string
      originalProposedAnswer: string
    }[]
  ) => {
    const smeId = effectiveSmeId
    if (!smeId || !reviewingDocument) return

    for (const item of accepted) {
      const result = await onSubmitAnswer({
        questionId: item.questionId,
        smeId,
        answerText: item.answerText,
        source: 'document-upload',
        sourceDocumentId: reviewingDocument.documentId,
        originalProposedAnswer: item.originalProposedAnswer,
        confidence: 'mostly-sure',
        channelUsed: 'email',
      })

      if (result) {
        setJustAnswered((prev) => new Set(prev).add(item.questionId))
        if (onEvaluateQuality) {
          setTimeout(() => onEvaluateQuality(result.id), 500)
        }
      }
    }
    setReviewingDocument(null)
  }

  const handleRegistered = (sme: SME) => {
    setCurrentUserSmeId(sme.id)
    setShowQuickRegister(false)
  }

  // Check if user can answer (has identity)
  const canAnswer =
    viewMode === 'my-questions' ? !!activeSmeId : !!currentUserSmeId

  // Empty states
  if (questions.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <div className="text-center space-y-2">
          <MessageSquare className="h-8 w-8 mx-auto opacity-50" />
          <p className="text-sm">No questions routed to experts yet.</p>
          <p className="text-xs">
            Route questions from the Specifications tab using &quot;Route to
            SME&quot;.
          </p>
        </div>
      </div>
    )
  }

  // Render a question card with optional thread and answer form
  const renderQuestionCard = (q: ClarificationQuestion) => {
    const qAnswers = answerMap.get(q.id) || []
    const hasAnswers = qAnswers.length > 0
    const assignedSme = roster.find((s) => s.id === q.assignedSmeId)

    return (
      <Card
        key={q.id}
        className={
          justAnswered.has(q.id)
            ? 'border-green-300 bg-green-50/50 dark:border-green-800 dark:bg-green-950/30'
            : ''
        }
      >
        <CardContent className="p-4 space-y-3">
          {/* Question header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 space-y-1">
              <p className="text-sm font-medium">{q.questionText}</p>
              <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                <span>Module: {q.sourceModuleId}</span>
                <span>&#8226;</span>
                <Badge
                  variant={
                    q.priority === 'high'
                      ? 'destructive'
                      : q.priority === 'medium'
                        ? 'secondary'
                        : 'outline'
                  }
                  className="text-[10px] px-1.5 py-0"
                >
                  {q.priority}
                </Badge>
                {assignedSme && viewMode === 'all-questions' && (
                  <>
                    <span>&#8226;</span>
                    <span>Assigned to: {assignedSme.name}</span>
                  </>
                )}
                <span>&#8226;</span>
                <span>
                  {new Date(q.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
            <ChannelStatusBadge status={q.status} />
          </div>

          {/* Answer thread */}
          {hasAnswers && (
            <>
              <Separator />
              <AnswerThread
                answers={qAnswers}
                roster={roster}
                documents={documents}
                onEvaluateQuality={onEvaluateQuality}
              />
            </>
          )}

          {/* Answer form */}
          {justAnswered.has(q.id) && !hasAnswers ? (
            <div className="flex items-center gap-2 text-green-600 py-2">
              <CheckCircle2 className="h-4 w-4" />
              <span className="text-sm font-medium">
                Answer submitted successfully
              </span>
            </div>
          ) : canAnswer ? (
            <>
              <Separator />
              <div className="space-y-2">
                <Textarea
                  placeholder={
                    hasAnswers
                      ? 'Add another answer...'
                      : 'Type your answer here...'
                  }
                  value={answerDrafts[q.id] || ''}
                  onChange={(e) =>
                    setAnswerDrafts((prev) => ({
                      ...prev,
                      [q.id]: e.target.value,
                    }))
                  }
                  className="min-h-[80px] text-sm"
                />
                <div className="flex items-center justify-between">
                  <Select
                    value={confidences[q.id] || 'mostly-sure'}
                    onValueChange={(v) =>
                      setConfidences((prev) => ({
                        ...prev,
                        [q.id]: v,
                      }))
                    }
                  >
                    <SelectTrigger className="h-8 w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="certain">Certain</SelectItem>
                      <SelectItem value="mostly-sure">
                        Mostly Sure
                      </SelectItem>
                      <SelectItem value="unsure">Unsure</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="flex gap-2">
                    {onUploadDocument && onExtractAnswers && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5"
                        onClick={() => setUploadingForQuestion(q.id)}
                      >
                        <Paperclip className="h-3.5 w-3.5" />
                        Upload Doc
                      </Button>
                    )}
                    <Button
                      size="sm"
                      className="gap-1.5"
                      disabled={
                        !answerDrafts[q.id]?.trim() || submitting[q.id]
                      }
                      onClick={() => handleSubmit(q.id)}
                    >
                      {submitting[q.id] ? (
                        'Submitting...'
                      ) : (
                        <>
                          <Send className="h-3.5 w-3.5" />
                          Submit Answer
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </>
          ) : viewMode === 'all-questions' ? (
            <>
              <Separator />
              <div className="rounded-md border border-dashed p-3 text-center space-y-2">
                <p className="text-xs text-muted-foreground">
                  Identify yourself to answer questions
                </p>
                <div className="flex items-center justify-center gap-2">
                  {roster.length > 0 && (
                    <Select
                      value={currentUserSmeId || ''}
                      onValueChange={(v) => setCurrentUserSmeId(v)}
                    >
                      <SelectTrigger className="h-8 w-48">
                        <SelectValue placeholder="I am..." />
                      </SelectTrigger>
                      <SelectContent>
                        {roster.map((sme) => (
                          <SelectItem key={sme.id} value={sme.id}>
                            {sme.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  {onRegisterSME && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5 text-xs"
                      onClick={() => setShowQuickRegister(true)}
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Register as new expert
                    </Button>
                  )}
                </div>
              </div>
            </>
          ) : null}
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header bar */}
      <div className="flex items-center gap-3 border-b px-6 py-3">
        {/* View mode toggle */}
        <Tabs
          value={viewMode}
          onValueChange={(v) =>
            setViewMode(v as 'all-questions' | 'my-questions')
          }
        >
          <TabsList className="h-8">
            <TabsTrigger value="all-questions" className="text-xs">
              All Questions
            </TabsTrigger>
            <TabsTrigger value="my-questions" className="text-xs">
              My Questions
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* SME Selector (My Questions only) */}
        {viewMode === 'my-questions' && smesWithQuestions.length > 0 && (
          <Select
            value={activeSmeId || ''}
            onValueChange={(v) => setSelectedSmeId(v)}
          >
            <SelectTrigger className="h-8 w-56">
              <SelectValue placeholder="Select expert..." />
            </SelectTrigger>
            <SelectContent>
              {smesWithQuestions.map((sme) => {
                const count = questions.filter(
                  (q) =>
                    q.assignedSmeId === sme.id &&
                    !answerMap.has(q.id)
                ).length
                return (
                  <SelectItem key={sme.id} value={sme.id}>
                    {sme.name}
                    {count > 0 && ` (${count} unanswered)`}
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
        )}

        {/* Identity indicator (All Questions mode) */}
        {viewMode === 'all-questions' && currentUserSmeId && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Answering as:</span>
            <Badge variant="secondary">
              {roster.find((s) => s.id === currentUserSmeId)?.name ||
                'Unknown'}
            </Badge>
          </div>
        )}

        {/* Stats + AI Interview */}
        <div className="flex items-center gap-2 ml-auto">
          <Badge variant="outline" className="text-amber-600">
            {unansweredQuestions.length} unanswered
          </Badge>
          <Badge variant="outline" className="text-green-600">
            {answeredQuestions.length} answered
          </Badge>
          {unansweredQuestions.length > 0 &&
            (viewMode === 'my-questions' ? activeSME : currentUserSmeId) && (
              <Button
                variant="outline"
                size="sm"
                className="h-7 gap-1.5 text-xs ml-2 border-primary/40 text-primary hover:bg-primary/10"
                onClick={() => setShowInterview(true)}
              >
                <Mic className="h-3.5 w-3.5" />
                Start AI Interview
              </Button>
            )}
        </div>
      </div>

      {/* Questions list */}
      <ScrollArea className="h-0 flex-1">
        <div className="space-y-4 p-6">
          {displayedQuestions.length === 0 && (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <div className="text-center space-y-2">
                <Inbox className="h-8 w-8 mx-auto opacity-50" />
                <p className="text-sm">
                  {viewMode === 'my-questions'
                    ? 'No questions assigned to this expert.'
                    : 'No questions available.'}
                </p>
              </div>
            </div>
          )}

          {/* Unanswered questions */}
          {unansweredQuestions.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-muted-foreground">
                Questions Awaiting Answers
              </h4>
              {unansweredQuestions.map(renderQuestionCard)}
            </div>
          )}

          {/* Answered questions (still open for more answers) */}
          {answeredQuestions.length > 0 && (
            <div className="space-y-3">
              {unansweredQuestions.length > 0 && (
                <Separator className="my-2" />
              )}
              <h4 className="text-sm font-semibold text-muted-foreground">
                Questions With Answers (open for more responses)
              </h4>
              {answeredQuestions.map(renderQuestionCard)}
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Voice Interview Dialog */}
      {(() => {
        const interviewSme =
          viewMode === 'my-questions'
            ? activeSME
            : roster.find((s) => s.id === currentUserSmeId)
        return (
          interviewSme &&
          unansweredQuestions.length > 0 && (
            <VoiceInterviewDialog
              open={showInterview}
              onOpenChange={setShowInterview}
              sme={interviewSme}
              questions={unansweredQuestions}
              onComplete={handleInterviewComplete}
              onGenerateFollowUp={onGenerateFollowUp}
            />
          )
        )
      })()}

      {/* Quick Register Dialog */}
      {onRegisterSME && (
        <QuickRegisterDialog
          open={showQuickRegister}
          onOpenChange={setShowQuickRegister}
          onRegister={onRegisterSME}
          onRegistered={handleRegistered}
        />
      )}

      {/* Document Upload Dialog (single-question mode) */}
      {uploadingForQuestion && onUploadDocument && onExtractAnswers && (
        <DocumentUploadDialog
          open={!!uploadingForQuestion}
          onOpenChange={(open) => {
            if (!open) setUploadingForQuestion(null)
          }}
          pendingQuestions={questions.filter(
            (q) => q.id === uploadingForQuestion
          )}
          smeId={effectiveSmeId || ''}
          onUpload={onUploadDocument}
          onExtract={onExtractAnswers}
          onExtractComplete={handleDocumentExtractComplete}
          singleQuestionMode
          preSelectedQuestionIds={[uploadingForQuestion]}
        />
      )}

      {/* Document Review Panel */}
      {reviewingDocument && (
        <DocumentReviewPanel
          open={!!reviewingDocument}
          onOpenChange={(open) => {
            if (!open) setReviewingDocument(null)
          }}
          extractedAnswers={reviewingDocument.extractedAnswers}
          questions={questions.filter(
            (q) => q.id === reviewingDocument.questionId
          )}
          smeId={effectiveSmeId || ''}
          documentId={reviewingDocument.documentId}
          onSubmitAnswers={handleDocumentAnswerSubmit}
        />
      )}
    </div>
  )
}
