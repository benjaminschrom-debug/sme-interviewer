'use client'

import { useState, useMemo } from 'react'
import { Filter } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ChannelStatusBadge } from './channel-status-badge'
import { AnswerThread } from './answer-thread'
import type {
  ClarificationQuestion,
  ClarificationAnswer,
  SME,
  UploadedDocument,
  QuestionStatus,
} from '@/lib/types'

type QuestionTrackerProps = {
  questions: ClarificationQuestion[]
  answers: ClarificationAnswer[]
  roster: SME[]
  documents: UploadedDocument[]
  onReEvaluateQuality?: (answerId: string) => void
}

export function QuestionTracker({
  questions,
  answers,
  roster,
  documents,
  onReEvaluateQuality,
}: QuestionTrackerProps) {
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [smeFilter, setSmeFilter] = useState<string>('all')

  const smeMap = useMemo(() => new Map(roster.map((s) => [s.id, s])), [roster])
  const answerMap = useMemo(() => {
    const map = new Map<string, ClarificationAnswer[]>()
    for (const a of answers) {
      const existing = map.get(a.questionId) || []
      existing.push(a)
      map.set(a.questionId, existing)
    }
    return map
  }, [answers])

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (statusFilter !== 'all' && q.status !== statusFilter) return false
      if (smeFilter !== 'all' && q.assignedSmeId !== smeFilter) return false
      return true
    })
  }, [questions, statusFilter, smeFilter])

  const stats = useMemo(() => {
    const total = questions.length
    const answered = questions.filter((q) => q.status === 'answered').length
    const pending = questions.filter((q) => q.status === 'pending').length
    const sent = questions.filter((q) => q.status === 'sent').length
    return { total, answered, pending, sent }
  }, [questions])

  if (questions.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <p className="text-sm">No clarification questions tracked yet.</p>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header stats */}
      <div className="flex items-center justify-between border-b px-6 py-3">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-semibold">Clarification Tracker</h3>
          <div className="flex gap-2">
            <Badge variant="secondary">{stats.total} total</Badge>
            <Badge variant="outline" className="text-green-600">
              {stats.answered} answered
            </Badge>
            <Badge variant="outline" className="text-blue-600">
              {stats.sent} sent
            </Badge>
            <Badge variant="outline" className="text-muted-foreground">
              {stats.pending} pending
            </Badge>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-8 w-32">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="sent">Sent</SelectItem>
              <SelectItem value="answered">Answered</SelectItem>
              <SelectItem value="declined">Declined</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
            </SelectContent>
          </Select>
          <Select value={smeFilter} onValueChange={setSmeFilter}>
            <SelectTrigger className="h-8 w-40">
              <SelectValue placeholder="SME" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Experts</SelectItem>
              {roster.map((sme) => (
                <SelectItem key={sme.id} value={sme.id}>
                  {sme.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Questions list */}
      <ScrollArea className="h-0 flex-1">
        <div className="space-y-3 p-6">
          {filteredQuestions.map((q) => {
            const sme = q.assignedSmeId ? smeMap.get(q.assignedSmeId) : null
            const qAnswers = answerMap.get(q.id) || []

            return (
              <Card key={q.id}>
                <CardContent className="p-4 space-y-3">
                  {/* Question header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-medium">{q.questionText}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>Module: {q.sourceModuleId}</span>
                        <span>&#8226;</span>
                        <span>Priority: {q.priority}</span>
                        {sme && (
                          <>
                            <span>&#8226;</span>
                            <span>Assigned: {sme.name}</span>
                          </>
                        )}
                        {q.channelUsed && (
                          <>
                            <span>&#8226;</span>
                            <span>Via: {q.channelUsed}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <ChannelStatusBadge status={q.status} />
                  </div>

                  {/* Answers */}
                  {qAnswers.length > 0 && (
                    <div className="border-t pt-3">
                      <AnswerThread
                        answers={qAnswers}
                        roster={roster}
                        documents={documents}
                        onEvaluateQuality={onReEvaluateQuality}
                      />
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
