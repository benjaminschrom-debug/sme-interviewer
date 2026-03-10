'use client'

import { useState, useEffect, useCallback } from 'react'
import type {
  SME,
  ClarificationQuestion,
  ClarificationAnswer,
  UploadedDocument,
  SMEMatchScore,
  AnswerQuality,
  ReferralEdge,
  ReputationScore,
  KnowledgeGraphData,
  BragSheetData,
} from '@/lib/types'
import type { SMEFormValues } from '@/lib/validations/sme-schema'

export function useSME() {
  const [roster, setRoster] = useState<SME[]>([])
  const [questions, setQuestions] = useState<ClarificationQuestion[]>([])
  const [answers, setAnswers] = useState<ClarificationAnswer[]>([])
  const [documents, setDocuments] = useState<UploadedDocument[]>([])
  const [referrals, setReferrals] = useState<ReferralEdge[]>([])
  const [reputationScores, setReputationScores] = useState<ReputationScore[]>([])
  const [loading, setLoading] = useState(true)

  const fetchRoster = useCallback(async () => {
    const res = await fetch('/api/sme/roster')
    if (res.ok) setRoster(await res.json())
  }, [])

  const fetchQuestions = useCallback(async () => {
    const res = await fetch('/api/sme/questions')
    if (res.ok) setQuestions(await res.json())
  }, [])

  const fetchAnswers = useCallback(async () => {
    const res = await fetch('/api/sme/answers')
    if (res.ok) setAnswers(await res.json())
  }, [])

  const fetchReferrals = useCallback(async () => {
    const res = await fetch('/api/sme/referrals')
    if (res.ok) setReferrals(await res.json())
  }, [])

  const fetchReputationScores = useCallback(async () => {
    const res = await fetch('/api/sme/reputation')
    if (res.ok) setReputationScores(await res.json())
  }, [])

  const refreshAll = useCallback(async () => {
    setLoading(true)
    await Promise.all([fetchRoster(), fetchQuestions(), fetchAnswers(), fetchReferrals()])
    setLoading(false)
  }, [fetchRoster, fetchQuestions, fetchAnswers, fetchReferrals])

  useEffect(() => {
    refreshAll()
  }, [refreshAll])

  // --- Reset / clear test data ---

  const clearAllData = useCallback(async () => {
    const res = await fetch('/api/sme/reset', { method: 'POST' })
    if (res.ok) {
      // The API clears roster & answers but preserves questions (reset to 'sent').
      // Re-fetch questions so local state reflects the reset statuses.
      setRoster([])
      await fetchQuestions()
      setAnswers([])
      setDocuments([])
      setReferrals([])
      setReputationScores([])
    }
    return res.ok
  }, [fetchQuestions])

  // --- Roster operations ---

  const addSME = useCallback(
    async (values: SMEFormValues): Promise<SME | null> => {
      const res = await fetch('/api/sme/roster', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      if (res.ok) {
        const newSME = (await res.json()) as SME
        setRoster((prev) => [...prev, newSME])
        return newSME
      }
      return null
    },
    []
  )

  const updateSME = useCallback(
    async (id: string, values: SMEFormValues): Promise<SME | null> => {
      const res = await fetch(`/api/sme/roster/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      if (res.ok) {
        const updated = (await res.json()) as SME
        setRoster((prev) => prev.map((s) => (s.id === id ? updated : s)))
        return updated
      }
      return null
    },
    []
  )

  const removeSME = useCallback(async (id: string): Promise<boolean> => {
    const res = await fetch(`/api/sme/roster/${id}`, { method: 'DELETE' })
    if (res.ok) {
      setRoster((prev) => prev.filter((s) => s.id !== id))
      return true
    }
    return false
  }, [])

  const importSMEsFromFile = useCallback(
    async (file: File): Promise<{ imported: number; failed: number } | null> => {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/sme/roster/import', {
        method: 'POST',
        body: formData,
      })
      if (res.ok) {
        const result = await res.json() as {
          imported: number
          failed: number
          results: Array<{ success: boolean; sme?: SME }>
        }
        const addedSMEs = result.results
          .filter((r) => r.success && r.sme)
          .map((r) => r.sme!)
        setRoster((prev) => [...prev, ...addedSMEs])
        return { imported: result.imported, failed: result.failed }
      }
      return null
    },
    []
  )

  // --- Question operations ---

  const createQuestion = useCallback(
    async (params: {
      questionText: string
      sourceSpecId: string
      sourceModuleId: string
      priority?: string
    }): Promise<ClarificationQuestion | null> => {
      const res = await fetch('/api/sme/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      })
      if (res.ok) {
        const newQ = (await res.json()) as ClarificationQuestion
        setQuestions((prev) => [...prev, newQ])
        return newQ
      }
      return null
    },
    []
  )

  const updateQuestion = useCallback(
    async (
      id: string,
      updates: Partial<ClarificationQuestion>
    ): Promise<ClarificationQuestion | null> => {
      const res = await fetch(`/api/sme/questions/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })
      if (res.ok) {
        const updated = (await res.json()) as ClarificationQuestion
        setQuestions((prev) => prev.map((q) => (q.id === id ? updated : q)))
        return updated
      }
      return null
    },
    []
  )

  // --- Answer operations ---

  const submitAnswer = useCallback(
    async (params: {
      questionId: string
      smeId: string
      answerText: string
      confidence?: string
      followUpNeeded?: boolean
      channelUsed?: string
      source?: string
      sourceDocumentId?: string
      originalProposedAnswer?: string
    }): Promise<ClarificationAnswer | null> => {
      const res = await fetch('/api/sme/answers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      })
      if (res.ok) {
        const newA = (await res.json()) as ClarificationAnswer
        setAnswers((prev) => [...prev, newA])
        // Also update question status locally
        setQuestions((prev) =>
          prev.map((q) =>
            q.id === params.questionId
              ? { ...q, status: 'answered' as const, answeredAt: newA.answeredAt }
              : q
          )
        )
        return newA
      }
      return null
    },
    []
  )

  const evaluateAnswerQuality = useCallback(
    async (
      answerId: string
    ): Promise<{ quality: AnswerQuality; reasoning: string } | null> => {
      const res = await fetch(`/api/sme/answers/${answerId}/quality`, {
        method: 'POST',
      })
      if (res.ok) {
        const result = (await res.json()) as {
          quality: AnswerQuality
          reasoning: string
        }
        setAnswers((prev) =>
          prev.map((a) =>
            a.id === answerId
              ? { ...a, quality: result.quality, qualityReasoning: result.reasoning }
              : a
          )
        )
        return result
      }
      return null
    },
    []
  )

  // --- Document operations ---

  const uploadDocument = useCallback(
    async (params: {
      file: File
      smeId: string
      questionIds: string[]
    }): Promise<UploadedDocument | null> => {
      const formData = new FormData()
      formData.append('file', params.file)
      formData.append('smeId', params.smeId)
      formData.append('questionIds', JSON.stringify(params.questionIds))

      const res = await fetch('/api/sme/documents', {
        method: 'POST',
        body: formData,
      })
      if (res.ok) {
        const doc = (await res.json()) as UploadedDocument
        setDocuments((prev) => [...prev, doc])
        return doc
      }
      return null
    },
    []
  )

  const extractAnswersFromDocument = useCallback(
    async (
      documentId: string
    ): Promise<UploadedDocument['extractedAnswers'] | null> => {
      const res = await fetch(`/api/sme/documents/${documentId}/extract`, {
        method: 'POST',
      })
      if (res.ok) {
        const result = (await res.json()) as {
          documentId: string
          extractedAnswers: UploadedDocument['extractedAnswers']
        }
        setDocuments((prev) =>
          prev.map((d) =>
            d.id === documentId
              ? { ...d, extractedAnswers: result.extractedAnswers, status: 'processed' as const }
              : d
          )
        )
        return result.extractedAnswers
      }
      return null
    },
    []
  )

  // --- AI Matching ---

  const matchSME = useCallback(
    async (params: {
      questionText: string
      specContent?: string
      moduleId?: string
      moduleName?: string
    }): Promise<SMEMatchScore[] | null> => {
      const res = await fetch('/api/sme/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      })
      if (res.ok) {
        const result = (await res.json()) as { rankings: SMEMatchScore[] }
        return result.rankings
      }
      return null
    },
    []
  )

  // --- Referral operations ---

  const createReferral = useCallback(
    async (params: {
      fromSmeId: string
      toSmeId: string
      questionId: string
      reason?: string
    }): Promise<ReferralEdge | null> => {
      const res = await fetch('/api/sme/referrals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      })
      if (res.ok) {
        const ref = (await res.json()) as ReferralEdge
        setReferrals((prev) => [...prev, ref])
        // Also update question assignment locally
        setQuestions((prev) =>
          prev.map((q) =>
            q.id === params.questionId
              ? { ...q, assignedSmeId: params.toSmeId, status: 'pending' as const }
              : q
          )
        )
        return ref
      }
      return null
    },
    []
  )

  // --- Interaction operations ---

  const createInteraction = useCallback(
    async (params: {
      type: 'thank-you' | 'helpful-vote' | 'view'
      targetSmeId: string
      questionId?: string
      answerId?: string
    }): Promise<boolean> => {
      const res = await fetch('/api/sme/interactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      })
      return res.ok
    },
    []
  )

  // --- Embedding operations ---

  const refreshEmbeddings = useCallback(async (): Promise<boolean> => {
    const res = await fetch('/api/sme/embeddings', { method: 'POST' })
    return res.ok
  }, [])

  // --- Follow-up operations ---

  const generateFollowUp = useCallback(
    async (
      question: string,
      answer: string
    ): Promise<{ followUp: string; reasoning: string } | null> => {
      const res = await fetch('/api/sme/follow-up', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, answer }),
      })
      if (res.ok) {
        const result = (await res.json()) as {
          followUp: { followUp: string; reasoning: string } | null
        }
        return result.followUp
      }
      return null
    },
    []
  )

  // --- Graph data ---

  const fetchGraphData = useCallback(async (): Promise<KnowledgeGraphData | null> => {
    const res = await fetch('/api/sme/graph')
    if (res.ok) return (await res.json()) as KnowledgeGraphData
    return null
  }, [])

  // --- Brag sheet ---

  const fetchBragSheet = useCallback(
    async (
      smeId: string,
      from: string,
      to: string
    ): Promise<BragSheetData | null> => {
      const res = await fetch(
        `/api/sme/brag-sheet/${smeId}?from=${from}&to=${to}`
      )
      if (res.ok) return (await res.json()) as BragSheetData
      return null
    },
    []
  )

  // --- Derived data ---

  const getQuestionsForSME = useCallback(
    (smeId: string) => questions.filter((q) => q.assignedSmeId === smeId),
    [questions]
  )

  const getAnswersForQuestion = useCallback(
    (questionId: string) => answers.filter((a) => a.questionId === questionId),
    [answers]
  )

  const getDocumentsForSME = useCallback(
    (smeId: string) => documents.filter((d) => d.smeId === smeId),
    [documents]
  )

  return {
    roster,
    questions,
    answers,
    documents,
    referrals,
    reputationScores,
    loading,
    refreshAll,
    clearAllData,
    addSME,
    updateSME,
    removeSME,
    importSMEsFromFile,
    createQuestion,
    updateQuestion,
    submitAnswer,
    evaluateAnswerQuality,
    uploadDocument,
    extractAnswersFromDocument,
    matchSME,
    createReferral,
    createInteraction,
    refreshEmbeddings,
    generateFollowUp,
    fetchGraphData,
    fetchBragSheet,
    fetchReputationScores,
    getQuestionsForSME,
    getAnswersForQuestion,
    getDocumentsForSME,
  }
}
