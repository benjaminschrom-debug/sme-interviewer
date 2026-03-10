'use client'

import { useState, useMemo, useCallback } from 'react'
import { ArrowRight, Users, Trash2 } from 'lucide-react'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { ModuleSidebar } from '@/components/module-sidebar'
import { SpecViewer } from '@/components/spec-viewer'
import { ChatPanel } from '@/components/chat-panel'
import { TechStackSelector } from '@/components/tech-stack-selector'
import { FileUploadScreen } from '@/components/file-upload-screen'
import { SpecGenerationLoading } from '@/components/spec-generation-loading'
import { NotificationsDropdown } from '@/components/notifications-dropdown'
import { SMERosterManager } from '@/components/sme/sme-roster-manager'
import { QuestionTracker } from '@/components/sme/question-tracker'
import { QuestionRouter } from '@/components/sme/question-router'
import { SMEInbox } from '@/components/sme/sme-inbox'
import { DocumentRepository } from '@/components/sme/document-repository'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useSME } from '@/hooks/use-sme'
import {
  mockModules,
  mockLegacySpecs,
  mockMessages,
  mockRewriteSpecs,
} from '@/lib/mock-data'
import type { Phase, Message, TechStack, Notification, SpecType, ContactChannel } from '@/lib/types'

type WorkflowStage =
  | 'upload'
  | 'generating'
  | 'sme-setup'
  | 'legacy'
  | 'tech-selection'
  | 'rewrite'

export default function Page() {
  const [workflowStage, setWorkflowStage] = useState<WorkflowStage>('upload')
  const [previousStage, setPreviousStage] = useState<WorkflowStage | null>(null)
  const [phase, setPhase] = useState<Phase>('legacy')
  const [selectedModuleId, setSelectedModuleId] = useState('auth')
  const [specType, setSpecType] = useState<'product' | 'technical'>('product')
  const [messages, setMessages] = useState<Message[]>(mockMessages)
  const [isChatCollapsed, setIsChatCollapsed] = useState(false)
  const [techStack, setTechStack] = useState<TechStack | null>(null)
  const [viewMode, setViewMode] = useState<'legacy' | 'modern'>('legacy')
  const [contentView, setContentView] = useState<'specifications' | 'clarifications' | 'inbox' | 'documents'>('specifications')
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: '1',
      type: 'clarification',
      title: 'Clarifications Needed',
      message: '5 questions need answers to complete the legacy analysis',
      timestamp: new Date(Date.now() - 1000 * 60 * 30),
      read: false,
    },
    {
      id: '2',
      type: 'clarification',
      title: 'Missing Context',
      message: 'Authentication module requires additional details about user roles',
      timestamp: new Date(Date.now() - 1000 * 60 * 45),
      read: false,
    },
  ])
  const [routingQuestion, setRoutingQuestion] = useState<{
    gapText: string
    specId: string
    moduleId: string
  } | null>(null)

  const sme = useSME()

  const questionCountBySME = useMemo(() => {
    const map = new Map<string, number>()
    for (const q of sme.questions) {
      if (q.assignedSmeId) {
        map.set(q.assignedSmeId, (map.get(q.assignedSmeId) || 0) + 1)
      }
    }
    return map
  }, [sme.questions])

  const selectedLegacyProductSpec = useMemo(
    () =>
      mockLegacySpecs.find(
        (s) => s.moduleId === selectedModuleId && s.type === 'product'
      ),
    [selectedModuleId]
  )

  const selectedLegacyTechnicalSpec = useMemo(
    () =>
      mockLegacySpecs.find(
        (s) => s.moduleId === selectedModuleId && s.type === 'technical'
      ),
    [selectedModuleId]
  )

  const selectedRewriteProductSpec = useMemo(
    () =>
      mockRewriteSpecs.find(
        (s) => s.moduleId === selectedModuleId && s.type === 'product'
      ),
    [selectedModuleId]
  )

  const selectedRewriteTechnicalSpec = useMemo(
    () =>
      mockRewriteSpecs.find(
        (s) => s.moduleId === selectedModuleId && s.type === 'technical'
      ),
    [selectedModuleId]
  )

  const totalGaps = useMemo(() => {
    return mockLegacySpecs.reduce(
      (sum, spec) => sum + (spec.gaps?.length || 0),
      0
    )
  }, [])

  const handleSendMessage = (content: string) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content,
      timestamp: new Date(),
    }
    setMessages((prev) => [...prev, newMessage])

    setTimeout(() => {
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content:
          'Thank you for the context. I will update the specifications accordingly.',
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, assistantMessage])
    }, 1000)
  }

  const handleGenerateSpec = () => {
    setWorkflowStage('generating')
  }

  const handleSpecGenerationComplete = () => {
    setWorkflowStage('sme-setup')
    setPhase('legacy')
  }

  const handleSMESetupContinue = () => {
    if (previousStage && previousStage !== 'sme-setup') {
      setWorkflowStage(previousStage)
      setPreviousStage(null)
    } else {
      setWorkflowStage('legacy')
    }
  }

  const handleOpenSMESetup = () => {
    setPreviousStage(workflowStage)
    setWorkflowStage('sme-setup')
  }

  const handleContinueToRewrite = () => {
    setWorkflowStage('tech-selection')
    setPhase('rewrite')
  }

  const handleTechStackComplete = (stack: TechStack) => {
    setTechStack(stack)
    setWorkflowStage('rewrite')

    const transitionMessage: Message = {
      id: Date.now().toString(),
      role: 'system',
      content: `Modern specifications generated using ${stack.frontend}, ${stack.backend}, and ${stack.database}.`,
      timestamp: new Date(),
    }
    setMessages((prev) => [...prev, transitionMessage])

    setNotifications([
      {
        id: Date.now().toString(),
        type: 'concern',
        title: 'Technical Decision Required',
        message: 'Database migration strategy needs review for user sessions',
        timestamp: new Date(),
        read: false,
      },
      {
        id: (Date.now() + 1).toString(),
        type: 'concern',
        title: 'Product Concern',
        message: 'Legacy feature parity may require additional API endpoints',
        timestamp: new Date(),
        read: false,
      },
    ])
  }

  const handleMarkAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    )
  }

  // Helper to find a module name from its id (searching through nested children)
  const findModuleName = useCallback((moduleId: string): string => {
    for (const mod of mockModules) {
      if (mod.id === moduleId) return mod.name
      if (mod.children) {
        const child = mod.children.find((c) => c.id === moduleId)
        if (child) return child.name
      }
    }
    return moduleId
  }, [])

  // Get the spec content for the routing dialog context
  const getSpecContent = useCallback(
    (specId: string): string => {
      const spec =
        mockLegacySpecs.find((s) => s.id === specId) ||
        mockRewriteSpecs.find((s) => s.id === specId)
      return spec?.content || ''
    },
    []
  )

  const handleRouteQuestion = useCallback(
    (gapText: string, specId: string, moduleId: string) => {
      setRoutingQuestion({ gapText, specId, moduleId })
    },
    []
  )

  const handleSendQuestion = useCallback(
    async (params: {
      questionText: string
      smeId: string
      channel: ContactChannel
      specId: string
      moduleId: string
    }) => {
      // Check if a question already exists for this gap text
      const existing = sme.questions.find(
        (q) => q.questionText === params.questionText
      )

      if (existing) {
        // Update existing question with assignment
        await sme.updateQuestion(existing.id, {
          assignedSmeId: params.smeId,
          status: 'sent',
        })
      } else {
        // Create a new question, then it will auto-match
        const newQ = await sme.createQuestion({
          questionText: params.questionText,
          sourceSpecId: params.specId,
          sourceModuleId: params.moduleId,
          priority: 'medium',
        })
        if (newQ) {
          await sme.updateQuestion(newQ.id, {
            assignedSmeId: params.smeId,
            status: 'sent',
          })
        }
      }

      setRoutingQuestion(null)
    },
    [sme]
  )

  const showSMEButton =
    workflowStage !== 'upload' &&
    workflowStage !== 'generating' &&
    workflowStage !== 'sme-setup'

  return (
    <div className="flex h-screen flex-col bg-background">
      {/* Header */}
      <header className="flex h-16 items-center justify-between border-b px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center">
            <Image src="/glover-logo.png" alt="Glover Logo" width={40} height={40} className="rounded-lg" />
          </div>
          <div>
            <h1 className="text-lg font-semibold">Legacy Code Analyzer</h1>
            <p className="text-xs text-muted-foreground">
              Analyze & modernize your codebase
            </p>
          </div>
        </div>
        {workflowStage === 'rewrite' && (
          <div className="absolute left-1/2 -translate-x-1/2">
            <Tabs
              value={viewMode}
              onValueChange={(v) => setViewMode(v as 'legacy' | 'modern')}
            >
              <TabsList>
                <TabsTrigger value="legacy">Legacy</TabsTrigger>
                <TabsTrigger value="modern">Modern</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        )}
        <div className="flex items-center gap-2">
          {showSMEButton && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="relative"
                    onClick={handleOpenSMESetup}
                  >
                    <Users className="h-5 w-5" />
                    {sme.roster.length > 0 && (
                      <Badge
                        variant="secondary"
                        className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full p-0 text-xs"
                      >
                        {sme.roster.length}
                      </Badge>
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Manage SME Roster</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          {showSMEButton && (
            <NotificationsDropdown
              notifications={notifications}
              onMarkAsRead={handleMarkAsRead}
            />
          )}
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-xs text-muted-foreground hover:text-destructive"
            onClick={async () => {
              if (window.confirm('Clear test data? This removes the SME roster, all answers, uploaded documents, and referrals. Questions are preserved.')) {
                await sme.clearAllData()
              }
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear test data
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {workflowStage === 'upload' ? (
          <FileUploadScreen onGenerateSpec={handleGenerateSpec} />
        ) : workflowStage === 'generating' ? (
          <SpecGenerationLoading onComplete={handleSpecGenerationComplete} />
        ) : workflowStage === 'sme-setup' ? (
          <SMERosterManager
            roster={sme.roster}
            questions={sme.questions}
            answers={sme.answers}
            questionCountBySME={questionCountBySME}
            reputationScores={sme.reputationScores}
            onAddSME={sme.addSME}
            onUpdateSME={sme.updateSME}
            onRemoveSME={sme.removeSME}
            onImportSMEs={sme.refreshAll}
            onContinue={handleSMESetupContinue}
            onFetchGraphData={sme.fetchGraphData}
            onFetchBragSheet={sme.fetchBragSheet}
            onFetchReputationScores={sme.fetchReputationScores}
          />
        ) : workflowStage === 'legacy' ? (
          <>
            <ModuleSidebar
              modules={mockModules}
              selectedModuleId={selectedModuleId}
              onSelectModule={setSelectedModuleId}
              specType={specType}
              onSpecTypeChange={setSpecType}
            />
            <div className="flex flex-1 flex-col overflow-hidden">
              <div className="flex items-center border-b px-6 py-2">
                <Tabs
                  value={contentView}
                  onValueChange={(v) =>
                    setContentView(v as 'specifications' | 'clarifications' | 'inbox' | 'documents')
                  }
                >
                  <TabsList className="h-8">
                    <TabsTrigger value="specifications" className="text-xs">
                      Specifications
                    </TabsTrigger>
                    <TabsTrigger value="clarifications" className="text-xs">
                      Clarifications
                      {sme.questions.length > 0 && (
                        <Badge variant="secondary" className="ml-1.5 h-4 px-1 text-xs">
                          {sme.questions.length}
                        </Badge>
                      )}
                    </TabsTrigger>
                    <TabsTrigger value="inbox" className="text-xs">
                      SME Inbox
                      {sme.questions.filter((q) => q.status === 'sent').length > 0 && (
                        <Badge variant="secondary" className="ml-1.5 h-4 px-1 text-xs bg-amber-100 text-amber-700">
                          {sme.questions.filter((q) => q.status === 'sent').length}
                        </Badge>
                      )}
                    </TabsTrigger>
                    <TabsTrigger value="documents" className="text-xs">
                      Documents
                      {sme.documents.length > 0 && (
                        <Badge variant="secondary" className="ml-1.5 h-4 px-1 text-xs">
                          {sme.documents.length}
                        </Badge>
                      )}
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
              <div className="flex-1 overflow-hidden">
                {contentView === 'specifications' ? (
                  <SpecViewer
                    productSpec={
                      specType === 'product' ? selectedLegacyProductSpec : undefined
                    }
                    technicalSpec={
                      specType === 'technical'
                        ? selectedLegacyTechnicalSpec
                        : undefined
                    }
                    questions={sme.questions}
                    roster={sme.roster}
                    onRouteQuestion={handleRouteQuestion}
                  />
                ) : contentView === 'clarifications' ? (
                  <QuestionTracker
                    questions={sme.questions}
                    answers={sme.answers}
                    roster={sme.roster}
                    documents={sme.documents}
                    onReEvaluateQuality={sme.evaluateAnswerQuality}
                  />
                ) : contentView === 'inbox' ? (
                  <SMEInbox
                    roster={sme.roster}
                    questions={sme.questions}
                    answers={sme.answers}
                    documents={sme.documents}
                    onSubmitAnswer={sme.submitAnswer}
                    onEvaluateQuality={sme.evaluateAnswerQuality}
                    onGenerateFollowUp={sme.generateFollowUp}
                    onUploadDocument={sme.uploadDocument}
                    onExtractAnswers={sme.extractAnswersFromDocument}
                    onRegisterSME={sme.addSME}
                  />
                ) : (
                  <DocumentRepository
                    documents={sme.documents}
                    questions={sme.questions}
                    roster={sme.roster}
                    answers={sme.answers}
                  />
                )}
              </div>
            </div>
            <ChatPanel
              messages={messages}
              onSendMessage={handleSendMessage}
              gapCount={totalGaps}
              isCollapsed={isChatCollapsed}
              onToggleCollapse={() => setIsChatCollapsed(!isChatCollapsed)}
            />
          </>
        ) : workflowStage === 'tech-selection' ? (
          <div className="flex-1 overflow-hidden">
            <TechStackSelector onComplete={handleTechStackComplete} />
          </div>
        ) : workflowStage === 'rewrite' ? (
          <>
            <ModuleSidebar
              modules={mockModules}
              selectedModuleId={selectedModuleId}
              onSelectModule={setSelectedModuleId}
              specType={specType}
              onSpecTypeChange={setSpecType}
            />
            <div className="flex flex-1 flex-col overflow-hidden">
              <div className="flex items-center justify-between border-b px-6 py-3">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium">Tech Stack:</span>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary" className="gap-1.5">
                      <span className="text-muted-foreground">Frontend:</span>
                      {techStack?.frontend}
                    </Badge>
                    <Badge variant="secondary" className="gap-1.5">
                      <span className="text-muted-foreground">Backend:</span>
                      {techStack?.backend}
                    </Badge>
                    <Badge variant="secondary" className="gap-1.5">
                      <span className="text-muted-foreground">Database:</span>
                      {techStack?.database}
                    </Badge>
                  </div>
                </div>
                <Select
                  value={techStack?.frontend}
                  onValueChange={(value) =>
                    techStack && setTechStack({ ...techStack, frontend: value })
                  }
                >
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Next.js 16">Next.js 16</SelectItem>
                    <SelectItem value="React 19">React 19</SelectItem>
                    <SelectItem value="Vue 3">Vue 3</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 overflow-hidden">
                {viewMode === 'legacy' ? (
                  <SpecViewer
                    productSpec={
                      specType === 'product'
                        ? selectedLegacyProductSpec
                        : undefined
                    }
                    technicalSpec={
                      specType === 'technical'
                        ? selectedLegacyTechnicalSpec
                        : undefined
                    }
                    title="Legacy Specifications"
                    showGaps={false}
                  />
                ) : (
                  <SpecViewer
                    productSpec={
                      specType === 'product'
                        ? selectedRewriteProductSpec
                        : undefined
                    }
                    technicalSpec={
                      specType === 'technical'
                        ? selectedRewriteTechnicalSpec
                        : undefined
                    }
                    title="Modern Specifications"
                    showGaps={false}
                  />
                )}
              </div>
            </div>
            <ChatPanel
              messages={messages}
              onSendMessage={handleSendMessage}
              isCollapsed={isChatCollapsed}
              onToggleCollapse={() => setIsChatCollapsed(!isChatCollapsed)}
            />
          </>
        ) : null}
      </div>

      {/* Footer */}
      {workflowStage === 'legacy' && (
        <footer className="flex h-16 items-center justify-between border-t px-6">
          <div className="flex items-center gap-2">
            {totalGaps > 0 && (
              <Badge variant="secondary">
                {totalGaps} clarifications needed
              </Badge>
            )}
          </div>
          <Button
            onClick={handleContinueToRewrite}
            size="lg"
            className="gap-2"
          >
            Continue to Rewrite Planning
            <ArrowRight className="h-4 w-4" />
          </Button>
        </footer>
      )}

      {/* Question Router Dialog */}
      {routingQuestion && (
        <QuestionRouter
          open={!!routingQuestion}
          onOpenChange={(open) => {
            if (!open) setRoutingQuestion(null)
          }}
          questionText={routingQuestion.gapText}
          specId={routingQuestion.specId}
          moduleId={routingQuestion.moduleId}
          moduleName={findModuleName(routingQuestion.moduleId)}
          specContent={getSpecContent(routingQuestion.specId)}
          roster={sme.roster}
          onMatchSME={sme.matchSME}
          onSend={handleSendQuestion}
        />
      )}
    </div>
  )
}
