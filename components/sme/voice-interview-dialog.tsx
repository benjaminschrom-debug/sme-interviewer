'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { useConversation } from '@elevenlabs/react'
import {
  Mic,
  MicOff,
  Volume2,
  SkipForward,
  Loader2,
  Phone,
  PhoneOff,
  Radio,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import type { ClarificationQuestion, ClarificationAnswer, SME } from '@/lib/types'

// ---------- Types ----------

type VoiceInterviewDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  sme: SME
  questions: ClarificationQuestion[]
  onComplete: (answers: Omit<ClarificationAnswer, 'id' | 'quality' | 'qualityReasoning'>[]) => void
  onGenerateFollowUp?: (question: string, answer: string) => Promise<{ followUp: string; reasoning: string } | null>
}

type TranscriptEntry = {
  role: 'interviewer' | 'sme'
  text: string
  questionId?: string
  isFollowUp?: boolean
}

type SpeechSupport = {
  recognition: boolean
  synthesis: boolean
}

type InterviewMode = 'elevenlabs' | 'legacy'

// ---------- Helpers ----------

function detectSpeechSupport(): SpeechSupport {
  if (typeof window === 'undefined') {
    return { recognition: false, synthesis: false }
  }
  const SpeechRecognition =
    (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
  return {
    recognition: !!SpeechRecognition,
    synthesis: 'speechSynthesis' in window,
  }
}

// ---------- Component ----------

export function VoiceInterviewDialog({
  open,
  onOpenChange,
  sme,
  questions,
  onComplete,
  onGenerateFollowUp,
}: VoiceInterviewDialogProps) {
  // --- Shared state ---
  const [phase, setPhase] = useState<'intro' | 'questioning' | 'review' | 'complete'>('intro')
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([])
  const [collectedAnswers, setCollectedAnswers] = useState<Map<string, string>>(new Map())
  const [transcriptOpen, setTranscriptOpen] = useState(false)

  // --- ElevenLabs state ---
  const [elevenLabsAvailable, setElevenLabsAvailable] = useState<boolean | null>(null)
  const [interviewMode, setInterviewMode] = useState<InterviewMode>('legacy')
  const [elevenLabsError, setElevenLabsError] = useState<string | null>(null)
  const [currentQuestionDisplay, setCurrentQuestionDisplay] = useState<string>('')
  const [currentQuestionNumber, setCurrentQuestionNumber] = useState(0)
  const [isWrappingUp, setIsWrappingUp] = useState(false) // agent said goodbye, transitioning soon

  // --- Legacy state ---
  const [currentIndex, setCurrentIndex] = useState(0)
  const [awaitingFollowUp, setAwaitingFollowUp] = useState(false)
  const [currentFollowUpQuestionId, setCurrentFollowUpQuestionId] = useState<string | null>(null)
  const [followUpCount, setFollowUpCount] = useState(0)
  const MAX_FOLLOW_UPS = 3
  const [isListening, setIsListening] = useState(false)
  const [isSpeakingLegacy, setIsSpeakingLegacy] = useState(false)
  const [textInput, setTextInput] = useState('')
  const [speechSupport] = useState<SpeechSupport>(detectSpeechSupport)

  const recognitionRef = useRef<any>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  // --- Mutable refs for ElevenLabs (avoids stale closures in callbacks) ---
  const currentQuestionIdRef = useRef<string | null>(null)
  const collectedAnswersRef = useRef<Map<string, string>>(new Map())
  const sessionActiveRef = useRef(false)
  const hasConnectedRef = useRef(false) // tracks whether we ever reached "connected"
  const firstQuestionAskedRef = useRef(false) // true once we detect the agent asking Q1
  const phaseRef = useRef(phase)
  const retryCountRef = useRef(0)
  const MAX_RETRIES = 2

  // Keep refs in sync
  useEffect(() => { phaseRef.current = phase }, [phase])
  useEffect(() => { collectedAnswersRef.current = collectedAnswers }, [collectedAnswers])

  const currentQuestion = questions[currentIndex]
  const progress = interviewMode === 'elevenlabs'
    ? (questions.length > 0 ? (currentQuestionNumber / questions.length) * 100 : 0)
    : (questions.length > 0 ? (currentIndex / questions.length) * 100 : 0)

  // --- useConversation hook (always called — satisfies rules of hooks) ---
  const conversation = useConversation({
    onConnect: (props: { conversationId: string }) => {
      console.log('[voice-interview] Connected! conversationId:', props.conversationId)
      hasConnectedRef.current = true
    },
    onMessage: (msg: { message: string; role: string; source?: string }) => {
      if (!sessionActiveRef.current) return // Ignore messages after session ended

      if (msg.role === 'agent' || msg.source === 'ai') {
        // Agent message — add to transcript and detect question changes
        setTranscript((prev) => [...prev, { role: 'interviewer', text: msg.message }])

        // --- Detect which question the agent is asking ---

        // Helper: extract keywords (words with 4+ characters)
        const getKeywords = (text: string): string[] =>
          text.toLowerCase()
            .replace(/[^a-z0-9\s]/g, '')
            .split(/\s+/)
            .filter((w) => w.length > 3)

        // Strategy 1: "QUESTION X:" marker (highest confidence)
        const markerMatch = msg.message.match(/\bQUESTION\s+(\d+)\s*:/i)
        if (markerMatch) {
          const qNum = parseInt(markerMatch[1], 10)
          if (qNum >= 1 && qNum <= questions.length) {
            const idx = qNum - 1
            currentQuestionIdRef.current = questions[idx].id
            setCurrentQuestionNumber(qNum)
            setCurrentQuestionDisplay(questions[idx].questionText)
            firstQuestionAskedRef.current = true
            console.log(`[voice-interview] → Q${qNum} detected via "QUESTION X:" marker`)
            return
          }
        }

        // Strategy 2: Fuzzy keyword match against known questions.
        // Only advance if the match is strong enough. We require the match
        // to be strictly FORWARD from the current position to prevent the
        // agent's greeting or acknowledgment from re-matching an old question.
        const agentKeywords = new Set(getKeywords(msg.message))
        if (agentKeywords.size >= 3) {
          const currentIdx = currentQuestionIdRef.current
            ? questions.findIndex((qq) => qq.id === currentQuestionIdRef.current)
            : -1

          let bestMatch = -1
          let bestScore = 0

          for (let i = 0; i < questions.length; i++) {
            const qKeywords = getKeywords(questions[i].questionText)
            if (qKeywords.length === 0) continue
            const matchCount = qKeywords.filter((w) => agentKeywords.has(w)).length
            const score = matchCount / qKeywords.length

            // Require higher threshold (60%) and that this is a NEW question
            // (strictly ahead of current), or it's Q1 and we haven't started yet
            const isForward = i > currentIdx || (i === 0 && !firstQuestionAskedRef.current)
            if (score > bestScore && score >= 0.6 && isForward) {
              bestScore = score
              bestMatch = i
            }
          }

          if (bestMatch >= 0) {
            const q = questions[bestMatch]
            currentQuestionIdRef.current = q.id
            setCurrentQuestionNumber(bestMatch + 1)
            setCurrentQuestionDisplay(q.questionText)
            firstQuestionAskedRef.current = true
            console.log(`[voice-interview] → Q${bestMatch + 1} detected via fuzzy match (${(bestScore * 100).toFixed(0)}%)`)
          }
        }
      } else if (msg.role === 'user') {
        // User speech transcription
        const userText = msg.message.trim()
        if (!userText) return

        // Don't store answers until the first question has actually been asked.
        // Before that, it's just the greeting/preamble exchange.
        if (!firstQuestionAskedRef.current) {
          console.log(`[voice-interview] User said (pre-question, not stored): "${userText.substring(0, 60)}..."`)
          setTranscript((prev) => [...prev, { role: 'sme', text: userText }])
          return
        }

        const questionId = currentQuestionIdRef.current
        console.log(`[voice-interview] User said: "${userText.substring(0, 80)}..." → Q: ${questionId}`)
        setTranscript((prev) => [...prev, { role: 'sme', text: userText, questionId: questionId ?? undefined }])

        // Store as answer for the current question
        if (questionId) {
          setCollectedAnswers((prev) => {
            const newMap = new Map(prev)
            const existing = newMap.get(questionId)
            if (existing) {
              newMap.set(questionId, `${existing}\n\n${userText}`)
            } else {
              newMap.set(questionId, userText)
            }
            collectedAnswersRef.current = newMap
            return newMap
          })
        }
      }
    },
    onDisconnect: (details: { reason: string; message?: string; closeCode?: number; closeReason?: string }) => {
      console.log('[voice-interview] Disconnected:', JSON.stringify(details))

      if (!sessionActiveRef.current) return // Not our session
      if (phaseRef.current !== 'questioning') return // Already moved on

      if (details.reason === 'error') {
        // Connection error — don't go to review, show error
        console.error('[voice-interview] Disconnected due to error:', details.message)
        const errorMsg = details.message || details.closeReason || 'Connection error'
        setElevenLabsError(errorMsg)
        sessionActiveRef.current = false

        // If we never actually connected, fall back to legacy
        if (!hasConnectedRef.current) {
          console.log('[voice-interview] Never connected — falling back to legacy')
          setInterviewMode('legacy')
          startLegacyInterview()
        }
        return
      }

      // reason === 'agent' or 'user' — normal disconnect, go to review
      if (hasConnectedRef.current) {
        sessionActiveRef.current = false
        setPhase('review')
      } else {
        // Disconnected before ever connecting — don't go to review
        console.warn('[voice-interview] Disconnected before connecting, reason:', details.reason)
        sessionActiveRef.current = false
      }
    },
    onStatusChange: (props: { status: string }) => {
      console.log('[voice-interview] Status changed:', props.status)
    },
    onError: (message: string, context?: any) => {
      console.error('[voice-interview] ElevenLabs error:', message, context)
      if (sessionActiveRef.current) {
        setElevenLabsError(message)
      }
    },
  })

  // --- ElevenLabs availability check ---
  useEffect(() => {
    if (!open) return
    let cancelled = false

    fetch('/api/sme/elevenlabs-signed-url')
      .then((res) => {
        if (!cancelled) setElevenLabsAvailable(res.ok)
      })
      .catch(() => {
        if (!cancelled) setElevenLabsAvailable(false)
      })
    return () => { cancelled = true }
  }, [open])

  // --- Auto-scroll transcript ---
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [transcript])

  // --- Reset state when dialog opens/closes ---
  useEffect(() => {
    if (open) {
      setCurrentIndex(0)
      setTranscript([])
      setCollectedAnswers(new Map())
      collectedAnswersRef.current = new Map()
      setIsListening(false)
      setIsSpeakingLegacy(false)
      setTextInput('')
      setPhase('intro')
      setFollowUpCount(0)
      setCurrentFollowUpQuestionId(null)
      setCurrentQuestionDisplay('')
      setCurrentQuestionNumber(0)
      setTranscriptOpen(false)
      setElevenLabsError(null)
      setIsWrappingUp(false)
      currentQuestionIdRef.current = null
      sessionActiveRef.current = false
      hasConnectedRef.current = false
      firstQuestionAskedRef.current = false
      retryCountRef.current = 0
    } else {
      // Cleanup
      stopListening()
      stopSpeaking()
      if (sessionActiveRef.current) {
        sessionActiveRef.current = false
        hasConnectedRef.current = false
        conversation.endSession().catch(() => {})
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // =====================
  // Legacy Web Speech API
  // =====================

  const speak = useCallback((text: string) => {
    if (!speechSupport.synthesis) return
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 0.95
    utterance.onstart = () => setIsSpeakingLegacy(true)
    utterance.onend = () => setIsSpeakingLegacy(false)
    utterance.onerror = () => setIsSpeakingLegacy(false)
    window.speechSynthesis.speak(utterance)
  }, [speechSupport.synthesis])

  const stopSpeaking = useCallback(() => {
    if (speechSupport.synthesis) {
      window.speechSynthesis.cancel()
    }
    setIsSpeakingLegacy(false)
  }, [speechSupport.synthesis])

  const startListening = useCallback(() => {
    if (!speechSupport.recognition) return

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = false
    recognition.lang = 'en-US'

    recognition.onresult = (event: any) => {
      const last = event.results[event.results.length - 1]
      if (last.isFinal) {
        const spokenText = last[0].transcript.trim()
        setTextInput((prev) => (prev ? prev + ' ' + spokenText : spokenText))
      }
    }

    recognition.onerror = () => setIsListening(false)
    recognition.onend = () => setIsListening(false)

    recognitionRef.current = recognition
    recognition.start()
    setIsListening(true)
  }, [speechSupport.recognition])

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      recognitionRef.current = null
    }
    setIsListening(false)
  }, [])

  // ====================
  // Start Interview
  // ====================

  const startElevenLabsSession = async (): Promise<boolean> => {
    try {
      // Get a fresh signed URL
      const res = await fetch('/api/sme/elevenlabs-signed-url')
      if (!res.ok) throw new Error(`Server returned ${res.status}`)
      const data = await res.json()
      if (!data.signedUrl) throw new Error('No signedUrl in response')

      // Build the question list for dynamic variables and contextual update
      const questionList = questions
        .map((q, i) => `${i + 1}. ${q.questionText}`)
        .join('\n')

      // Set initial question tracking
      currentQuestionIdRef.current = questions[0]?.id ?? null
      setCurrentQuestionNumber(1)
      setCurrentQuestionDisplay(questions[0]?.questionText ?? '')

      // Reset connection tracking
      hasConnectedRef.current = false
      firstQuestionAskedRef.current = false
      sessionActiveRef.current = true

      console.log('[voice-interview] Starting ElevenLabs session (attempt', retryCountRef.current + 1, ')...')

      // Use dynamicVariables to inject context into the agent's prompt.
      // On the ElevenLabs agent dashboard, the prompt should reference:
      //   {{sme_name}}, {{sme_role}}, {{question_count}}, {{question_list}}
      //
      // Also register client tools that the agent's dashboard config expects.
      // These tools let the agent programmatically advance through questions.
      await conversation.startSession({
        signedUrl: data.signedUrl,
        dynamicVariables: {
          sme_name: sme.name,
          sme_role: sme.role,
          question_count: questions.length,
          question_list: questionList,
          first_question: questions[0]?.questionText ?? '',
        },
        clientTools: {
          getNextQuestion: (params: any) => {
            // Agent calls this to get the next question to ask.
            // Find where we currently are and advance to the next one.
            const currentIdx = currentQuestionIdRef.current
              ? questions.findIndex((q) => q.id === currentQuestionIdRef.current)
              : -1
            const nextIdx = currentIdx + 1

            if (nextIdx < questions.length) {
              const q = questions[nextIdx]
              currentQuestionIdRef.current = q.id
              setCurrentQuestionNumber(nextIdx + 1)
              setCurrentQuestionDisplay(q.questionText)
              firstQuestionAskedRef.current = true
              console.log(`[voice-interview] getNextQuestion → Q${nextIdx + 1}: ${q.questionText.substring(0, 60)}...`)
              return `QUESTION ${nextIdx + 1}: ${q.questionText}`
            }

            console.log('[voice-interview] getNextQuestion → ALL_QUESTIONS_COMPLETE')
            return 'ALL_QUESTIONS_COMPLETE — ask "Is there anything else you\'d like to add before we wrap up?", wait for their response, then call the completeInterview tool to end the session.'
          },
          submitAnswer: (params: any) => {
            // Agent calls this to record an answer for the current question.
            // This is the authoritative way to attribute answers to questions.
            const questionId = params?.questionId || currentQuestionIdRef.current
            const answerText = params?.answer || params?.text || params?.response || ''

            console.log(`[voice-interview] submitAnswer called — questionId: ${questionId}, answer: "${String(answerText).substring(0, 60)}..."`)

            if (questionId && answerText) {
              setCollectedAnswers((prev) => {
                const newMap = new Map(prev)
                const existing = newMap.get(questionId)
                if (existing) {
                  newMap.set(questionId, `${existing}\n\n${answerText}`)
                } else {
                  newMap.set(questionId, answerText)
                }
                collectedAnswersRef.current = newMap
                return newMap
              })
              return 'Answer recorded successfully'
            }
            return 'Answer recorded'
          },
          generateFollowUp: (params: any) => {
            // Agent can call this but we handle follow-ups via the prompt instructions
            return 'Follow-up noted'
          },
          completeInterview: () => {
            // Agent signals the interview is done.
            // Wait until the agent finishes speaking its goodbye, then end.
            console.log('[voice-interview] Agent called completeInterview — waiting for agent to finish speaking...')

            if (sessionActiveRef.current) {
              setIsWrappingUp(true)

              // Poll until the agent stops speaking, then end gracefully.
              // Safety cap at 30s so we don't hang forever.
              let elapsed = 0
              const POLL_INTERVAL = 500
              const MAX_WAIT = 30000

              const pollTimer = setInterval(() => {
                elapsed += POLL_INTERVAL

                if (!sessionActiveRef.current) {
                  // Session was ended by user (e.g. "End Interview Early")
                  clearInterval(pollTimer)
                  return
                }

                const stillSpeaking = conversation.isSpeaking
                const timedOut = elapsed >= MAX_WAIT

                if (!stillSpeaking || timedOut) {
                  clearInterval(pollTimer)

                  if (timedOut) {
                    console.log('[voice-interview] Safety timeout reached — ending session')
                  } else {
                    console.log(`[voice-interview] Agent finished speaking after ${(elapsed / 1000).toFixed(1)}s — transitioning to review`)
                  }

                  // Small extra pause so the last audio fully plays out
                  setTimeout(() => {
                    if (sessionActiveRef.current) {
                      sessionActiveRef.current = false
                      hasConnectedRef.current = false
                      setIsWrappingUp(false)
                      conversation.endSession().catch(() => {})
                      setPhase('review')
                    }
                  }, 1500)
                }
              }, POLL_INTERVAL)
            }
            return 'Interview complete. Please say a brief goodbye to the interviewee now.'
          },
        },
      })

      console.log('[voice-interview] startSession() resolved successfully')

      // Wait briefly for connection to establish, then send contextual update
      // with the full interview instructions
      await new Promise((resolve) => setTimeout(resolve, 1500))

      if (hasConnectedRef.current && sessionActiveRef.current) {
        // Send a contextual update with the full interview context
        // This instructs the agent mid-conversation about what to do
        const contextUpdate = `INTERVIEW CONTEXT: You are interviewing ${sme.name} (${sme.role}). Ask these ${questions.length} questions one at a time, in order. Say "QUESTION X:" before each question.

QUESTIONS:
${questionList}

IMPORTANT — after asking all ${questions.length} questions and receiving answers, you MUST:
1. Ask: "Is there anything else you'd like to add before we wrap up?"
2. Wait for their response.
3. If they say no (or nothing more to add), say a brief thank you and immediately call the completeInterview tool to end the session.
4. If they add something, acknowledge it, then call the completeInterview tool.
Do NOT keep the conversation going after this closing question. Call completeInterview as soon as the interviewee is done.

Start with QUESTION 1 now.`

        try {
          conversation.sendContextualUpdate(contextUpdate)
          console.log('[voice-interview] Sent contextual update with questions')
        } catch (e) {
          console.warn('[voice-interview] Failed to send contextual update:', e)
        }
      }

      return true
    } catch (err) {
      console.error('[voice-interview] Failed to start ElevenLabs session:', err)
      sessionActiveRef.current = false
      hasConnectedRef.current = false
      const errMsg = err instanceof Error ? err.message : String(err)

      // Retry on transient errors (including override rejections)
      if (retryCountRef.current < MAX_RETRIES) {
        retryCountRef.current++
        console.log('[voice-interview] Retrying... attempt', retryCountRef.current + 1)
        setElevenLabsError(`Connection attempt ${retryCountRef.current} failed, retrying...`)

        // Brief pause before retry
        await new Promise((resolve) => setTimeout(resolve, 1000))
        return startElevenLabsSession()
      }

      setElevenLabsError(errMsg)
      return false
    }
  }

  const handleStartInterview = async () => {
    setPhase('questioning')
    setElevenLabsError(null)
    retryCountRef.current = 0

    if (elevenLabsAvailable) {
      // --- ElevenLabs path (imperative, no lifecycle issues) ---
      setInterviewMode('elevenlabs')

      const success = await startElevenLabsSession()
      if (!success) {
        // All retries exhausted — fall back to legacy mode
        console.log('[voice-interview] Falling back to legacy mode')
        setInterviewMode('legacy')
        startLegacyInterview()
      }
    } else {
      // --- Legacy path ---
      setInterviewMode('legacy')
      startLegacyInterview()
    }
  }

  const startLegacyInterview = () => {
    const introText = `Hello ${sme.name}. I have ${questions.length} question${questions.length !== 1 ? 's' : ''} that need your expertise. Let's go through them one at a time.`
    setTranscript((prev) => [...prev, { role: 'interviewer', text: introText }])

    if (speechSupport.synthesis) {
      speak(introText)
    }

    setTimeout(() => {
      const first = questions[0]
      if (first) {
        const questionText = `Question 1 of ${questions.length}: ${first.questionText}`
        setTranscript((prev) => [
          ...prev,
          { role: 'interviewer', text: questionText, questionId: first.id },
        ])
        if (speechSupport.synthesis) {
          speak(questionText)
        }
      }
    }, 500)
  }

  // ====================
  // Legacy answer flow
  // ====================

  const moveToNextQuestion = (fromIndex: number) => {
    const nextIndex = fromIndex + 1
    if (nextIndex < questions.length) {
      setCurrentIndex(nextIndex)
      setCurrentFollowUpQuestionId(null)
      const nextQ = questions[nextIndex]
      const ack = 'Thank you. Next question:'
      const questionText = `Question ${nextIndex + 1} of ${questions.length}: ${nextQ.questionText}`

      setTimeout(() => {
        setTranscript((prev) => [
          ...prev,
          { role: 'interviewer', text: ack },
          { role: 'interviewer', text: questionText, questionId: nextQ.id },
        ])
        if (speechSupport.synthesis) {
          speak(`${ack} ${questionText}`)
        }
      }, 300)
    } else {
      const closing = 'Thank you for answering all the questions. Please review your responses before submitting.'
      setTranscript((prev) => [...prev, { role: 'interviewer', text: closing }])
      if (speechSupport.synthesis) {
        speak(closing)
      }
      setPhase('review')
    }
  }

  const handleSubmitAnswer = async () => {
    if (!textInput.trim() || !currentQuestion) return

    const answerText = textInput.trim()
    const isFollowUpAnswer = currentFollowUpQuestionId !== null

    setTranscript((prev) => [
      ...prev,
      { role: 'sme', text: answerText, questionId: currentQuestion.id, isFollowUp: isFollowUpAnswer },
    ])

    setCollectedAnswers((prev) => {
      const newMap = new Map(prev)
      const existing = newMap.get(currentQuestion.id)
      if (isFollowUpAnswer && existing) {
        newMap.set(currentQuestion.id, `${existing}\n\n[Follow-up]: ${answerText}`)
      } else {
        newMap.set(currentQuestion.id, answerText)
      }
      return newMap
    })

    setTextInput('')
    stopListening()

    if (followUpCount < MAX_FOLLOW_UPS && onGenerateFollowUp) {
      setAwaitingFollowUp(true)
      try {
        const fullAnswer = (() => {
          const existing = collectedAnswers.get(currentQuestion.id)
          if (isFollowUpAnswer && existing) {
            return `${existing}\n\n[Follow-up]: ${answerText}`
          }
          return answerText
        })()
        const result = await onGenerateFollowUp(currentQuestion.questionText, fullAnswer)
        setAwaitingFollowUp(false)

        if (result) {
          setCurrentFollowUpQuestionId(currentQuestion.id)
          setFollowUpCount((c) => c + 1)
          const round = followUpCount + 1
          const followUpText = `Follow-up ${round}: ${result.followUp}`
          setTranscript((prev) => [
            ...prev,
            { role: 'interviewer', text: followUpText, questionId: currentQuestion.id, isFollowUp: true },
          ])
          if (speechSupport.synthesis) {
            speak(result.followUp)
          }
          return
        }
      } catch {
        setAwaitingFollowUp(false)
      }
    }

    setCurrentFollowUpQuestionId(null)
    setFollowUpCount(0)
    moveToNextQuestion(currentIndex)
  }

  const handleSkipQuestion = () => {
    if (!currentQuestion) return

    setTranscript((prev) => [
      ...prev,
      { role: 'sme', text: '(Skipped)', questionId: currentQuestion.id },
    ])

    setTextInput('')
    stopListening()
    setFollowUpCount(0)
    setCurrentFollowUpQuestionId(null)

    const nextIndex = currentIndex + 1
    if (nextIndex < questions.length) {
      setCurrentIndex(nextIndex)
      const nextQ = questions[nextIndex]
      const questionText = `Question ${nextIndex + 1} of ${questions.length}: ${nextQ.questionText}`

      setTimeout(() => {
        setTranscript((prev) => [
          ...prev,
          { role: 'interviewer', text: questionText, questionId: nextQ.id },
        ])
        if (speechSupport.synthesis) {
          speak(questionText)
        }
      }, 300)
    } else {
      const closing = 'Interview complete. Please review your responses.'
      setTranscript((prev) => [...prev, { role: 'interviewer', text: closing }])
      setPhase('review')
    }
  }

  // ====================
  // ElevenLabs controls
  // ====================

  const handleEndEarlyElevenLabs = async () => {
    sessionActiveRef.current = false
    hasConnectedRef.current = false
    try { await conversation.endSession() } catch { /* ignore */ }
    setPhase('review')
  }

  // ====================
  // Review / Complete
  // ====================

  const handleEditAnswer = (questionId: string, text: string) => {
    setCollectedAnswers((prev) => {
      const newMap = new Map(prev)
      newMap.set(questionId, text)
      return newMap
    })
  }

  const handleCompleteInterview = () => {
    const answers: Omit<ClarificationAnswer, 'id' | 'quality' | 'qualityReasoning'>[] = []

    for (const [questionId, answerText] of collectedAnswers) {
      if (answerText && answerText !== '(Skipped)') {
        answers.push({
          questionId,
          smeId: sme.id,
          answerText,
          followUpNeeded: false,
          answeredAt: new Date().toISOString(),
          channelUsed: 'voice',
          source: 'voice-interview',
        })
      }
    }

    setPhase('complete')
    onComplete(answers)
  }

  // ====================
  // Render
  // ====================

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Voice Interview
            {interviewMode === 'elevenlabs' && phase === 'questioning' ? (
              <Badge variant="secondary" className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200">
                <Radio className="h-3 w-3 mr-1 animate-pulse" />
                ElevenLabs
              </Badge>
            ) : speechSupport.recognition ? (
              <Badge variant="secondary" className="text-xs">Voice enabled</Badge>
            ) : (
              <Badge variant="outline" className="text-xs">Text mode</Badge>
            )}
            {onGenerateFollowUp && (
              <Badge variant="outline" className="text-xs text-violet-600 border-violet-300">
                Socratic Mode
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        {/* ========== Intro phase ========== */}
        {phase === 'intro' && (
          <div className="space-y-4 py-4">
            <Card>
              <CardContent className="p-4 space-y-2">
                <p className="text-sm font-medium">Interview with {sme.name}</p>
                <p className="text-xs text-muted-foreground">{sme.role}</p>
                <p className="text-sm text-muted-foreground">
                  This interview has {questions.length} question{questions.length !== 1 ? 's' : ''} that need {sme.name}&apos;s expertise.
                </p>

                {elevenLabsAvailable === null && (
                  <p className="text-sm text-muted-foreground flex items-center gap-2">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Checking voice capabilities...
                  </p>
                )}
                {elevenLabsAvailable === true && (
                  <div className="space-y-1">
                    <p className="text-sm text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                      <Radio className="h-3.5 w-3.5" />
                      Natural voice conversation available
                    </p>
                    <p className="text-xs text-muted-foreground">
                      The AI interviewer will speak questions naturally and listen for your spoken answers.
                      No buttons needed — just have a conversation.
                    </p>
                  </div>
                )}
                {elevenLabsAvailable === false && (
                  <>
                    {speechSupport.recognition && speechSupport.synthesis ? (
                      <p className="text-sm text-muted-foreground">
                        Questions will be read aloud and you can respond using your microphone.
                        You can also type responses in the text area.
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Questions will be displayed as text. Type your responses in the text area below each question.
                      </p>
                    )}
                  </>
                )}

                {onGenerateFollowUp && (
                  <p className="text-sm text-violet-600 dark:text-violet-400 font-medium">
                    Socratic Mode is active — the AI interviewer will ask follow-up questions to extract deeper details from brief or vague answers.
                  </p>
                )}
              </CardContent>
            </Card>
            <Button
              onClick={handleStartInterview}
              className="w-full gap-2"
              disabled={elevenLabsAvailable === null}
            >
              {elevenLabsAvailable ? (
                <Phone className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
              {elevenLabsAvailable === null
                ? 'Checking...'
                : elevenLabsAvailable
                  ? 'Start Conversation'
                  : 'Start Interview'}
            </Button>
          </div>
        )}

        {/* ========== Questioning phase — ElevenLabs mode ========== */}
        {phase === 'questioning' && interviewMode === 'elevenlabs' && (
          <div className="space-y-4">
            {/* Progress */}
            <div className="flex items-center gap-3">
              <Progress value={progress} className="h-2 flex-1" />
              <span className="text-xs text-muted-foreground whitespace-nowrap">
                {currentQuestionNumber} / {questions.length}
              </span>
            </div>

            {/* Current question display */}
            {currentQuestionDisplay && (
              <Card className="bg-muted/50">
                <CardContent className="p-3">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Current Question</p>
                  <p className="text-sm">{currentQuestionDisplay}</p>
                </CardContent>
              </Card>
            )}

            {/* Error display */}
            {elevenLabsError && (
              <div className="flex items-center gap-2 text-destructive text-sm p-2 rounded-md bg-destructive/10">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                <span>{elevenLabsError}</span>
              </div>
            )}

            {/* Status indicator */}
            <div className="flex items-center justify-center gap-3 py-4">
              {isWrappingUp && (
                <div className="flex items-center gap-2 text-violet-600">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span className="text-sm font-medium">Wrapping up — moving to review...</span>
                </div>
              )}
              {!isWrappingUp && conversation.status === 'connecting' && (
                <div className="flex items-center gap-2 text-amber-600">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span className="text-sm font-medium">Connecting...</span>
                </div>
              )}
              {!isWrappingUp && conversation.status === 'connected' && conversation.isSpeaking && (
                <div className="flex items-center gap-2 text-emerald-600">
                  <Volume2 className="h-5 w-5 animate-pulse" />
                  <span className="text-sm font-medium">Agent speaking...</span>
                </div>
              )}
              {!isWrappingUp && conversation.status === 'connected' && !conversation.isSpeaking && (
                <div className="flex items-center gap-2 text-blue-600">
                  <Mic className="h-5 w-5 animate-pulse" />
                  <span className="text-sm font-medium">Listening...</span>
                </div>
              )}
              {!isWrappingUp && conversation.status === 'disconnected' && !elevenLabsError && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span className="text-sm">Starting session...</span>
                </div>
              )}
              {!isWrappingUp && conversation.status === 'disconnected' && elevenLabsError && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <PhoneOff className="h-5 w-5" />
                  <span className="text-sm">Disconnected</span>
                </div>
              )}
            </div>

            {/* Transcript */}
            <ScrollArea className="h-48 rounded-md border p-3">
              <div ref={scrollRef} className="space-y-3">
                {transcript.map((entry, i) => (
                  <div
                    key={i}
                    className={`flex ${entry.role === 'sme' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                        entry.role === 'sme'
                          ? 'bg-primary text-primary-foreground'
                          : entry.isFollowUp
                            ? 'bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800'
                            : 'bg-muted'
                      }`}
                    >
                      {entry.isFollowUp && entry.role === 'interviewer' && (
                        <Badge variant="outline" className="text-xs mb-1 text-amber-600 border-amber-300">Follow-up</Badge>
                      )}
                      {entry.text}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>

            {/* End early button */}
            <div className="flex justify-end">
              <Button
                variant="destructive"
                size="sm"
                className="gap-1.5"
                onClick={handleEndEarlyElevenLabs}
              >
                <PhoneOff className="h-3.5 w-3.5" />
                End Interview Early
              </Button>
            </div>
          </div>
        )}

        {/* ========== Questioning phase — Legacy mode ========== */}
        {phase === 'questioning' && interviewMode === 'legacy' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Progress value={progress} className="h-2 flex-1" />
              <span className="text-xs text-muted-foreground whitespace-nowrap">
                {currentIndex + 1} / {questions.length}
              </span>
              {followUpCount > 0 && (
                <Badge variant="outline" className="text-xs text-violet-600 border-violet-300 whitespace-nowrap">
                  Follow-up {followUpCount}/{MAX_FOLLOW_UPS}
                </Badge>
              )}
            </div>

            <ScrollArea className="h-64 rounded-md border p-3">
              <div ref={scrollRef} className="space-y-3">
                {transcript.map((entry, i) => (
                  <div
                    key={i}
                    className={`flex ${entry.role === 'sme' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                        entry.role === 'sme'
                          ? 'bg-primary text-primary-foreground'
                          : entry.isFollowUp
                            ? 'bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800'
                            : 'bg-muted'
                      }`}
                    >
                      {entry.isFollowUp && entry.role === 'interviewer' && (
                        <Badge variant="outline" className="text-xs mb-1 text-amber-600 border-amber-300">Follow-up</Badge>
                      )}
                      {entry.text}
                    </div>
                  </div>
                ))}
                {awaitingFollowUp && (
                  <div className="flex justify-start">
                    <div className="bg-muted rounded-lg px-3 py-2 text-sm flex items-center gap-2">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Analyzing response...
                    </div>
                  </div>
                )}
                {isSpeakingLegacy && (
                  <div className="flex justify-start">
                    <div className="bg-muted rounded-lg px-3 py-2 text-sm flex items-center gap-2">
                      <Volume2 className="h-3 w-3 animate-pulse" />
                      Speaking...
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            <div className="space-y-2">
              <div className="flex gap-2">
                <Textarea
                  placeholder={
                    isListening
                      ? 'Listening... speak your answer or type here'
                      : 'Type your answer...'
                  }
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      handleSubmitAnswer()
                    }
                  }}
                  className="min-h-[60px] resize-none flex-1"
                />
                <div className="flex flex-col gap-1">
                  {speechSupport.recognition && (
                    <Button
                      variant={isListening ? 'destructive' : 'outline'}
                      size="icon"
                      className="h-9 w-9"
                      onClick={isListening ? stopListening : startListening}
                    >
                      {isListening ? (
                        <MicOff className="h-4 w-4" />
                      ) : (
                        <Mic className="h-4 w-4" />
                      )}
                    </Button>
                  )}
                  <Button
                    size="icon"
                    className="h-9 w-9"
                    onClick={handleSubmitAnswer}
                    disabled={!textInput.trim()}
                  >
                    <ArrowIcon className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">
                  Press Enter to submit, Shift+Enter for new line
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 text-xs"
                  onClick={handleSkipQuestion}
                >
                  <SkipForward className="h-3 w-3" />
                  Skip
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ========== Review phase ========== */}
        {phase === 'review' && (
          <ScrollArea className="max-h-[60vh]">
            <div className="space-y-4 pr-4">
              <p className="text-sm text-muted-foreground">
                Review and edit your answers before submitting.
              </p>

              {transcript.length > 0 && (
                <Collapsible open={transcriptOpen} onOpenChange={setTranscriptOpen}>
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-7 gap-1.5 text-xs w-full justify-between">
                      <span>View Full Transcript ({transcript.length} messages)</span>
                      {transcriptOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <Card className="mt-2">
                      <CardContent className="p-3">
                        <ScrollArea className="h-48">
                          <div className="space-y-2">
                            {transcript.map((entry, i) => (
                              <div key={i} className="text-xs">
                                <span className={`font-medium ${entry.role === 'sme' ? 'text-primary' : 'text-muted-foreground'}`}>
                                  {entry.role === 'sme' ? sme.name : 'Interviewer'}
                                  {entry.isFollowUp ? ' (follow-up)' : ''}:
                                </span>{' '}
                                <span>{entry.text}</span>
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                      </CardContent>
                    </Card>
                  </CollapsibleContent>
                </Collapsible>
              )}

              {questions.map((q, i) => {
                const answer = collectedAnswers.get(q.id)
                const wasSkipped = !answer || answer === '(Skipped)'

                return (
                  <Card key={q.id}>
                    <CardContent className="p-4 space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          Q{i + 1}
                        </Badge>
                        <p className="text-sm font-medium">{q.questionText}</p>
                      </div>
                      {wasSkipped ? (
                        <div className="space-y-2">
                          <Badge variant="secondary" className="text-xs">Skipped</Badge>
                          <Textarea
                            placeholder="Provide an answer now..."
                            value=""
                            onChange={(e) => handleEditAnswer(q.id, e.target.value)}
                            className="min-h-[60px] text-sm"
                          />
                        </div>
                      ) : (
                        <Textarea
                          value={answer}
                          onChange={(e) => handleEditAnswer(q.id, e.target.value)}
                          className="min-h-[60px] text-sm"
                        />
                      )}
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </ScrollArea>
        )}

        {/* ========== Complete phase ========== */}
        {phase === 'complete' && (
          <div className="py-8 text-center space-y-2">
            <p className="text-sm font-medium">Interview complete!</p>
            <p className="text-xs text-muted-foreground">
              {collectedAnswers.size} answer{collectedAnswers.size !== 1 ? 's' : ''} submitted
              for quality evaluation.
            </p>
          </div>
        )}

        {/* ========== Footer ========== */}
        <DialogFooter>
          {phase === 'review' && (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleCompleteInterview}
                disabled={collectedAnswers.size === 0}
                className="gap-2"
              >
                Submit {collectedAnswers.size} Answer{collectedAnswers.size !== 1 ? 's' : ''}
              </Button>
            </>
          )}
          {phase === 'complete' && (
            <Button onClick={() => onOpenChange(false)}>Close</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  )
}
