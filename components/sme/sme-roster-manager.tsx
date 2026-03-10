'use client'

import { useState, useEffect, useCallback } from 'react'
import { UserPlus, ArrowRight, Search, Users, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { SMECard } from './sme-card'
import { SMEForm } from './sme-form'
import { RosterImportDialog } from './roster-import-dialog'
import { KnowledgeGraph } from './knowledge-graph'
import { BragSheetViewer } from './brag-sheet-viewer'
import { ImpactDashboard } from './impact-dashboard'
import type {
  SME,
  KnowledgeGraphData,
  ReputationScore,
  BragSheetData,
  ClarificationQuestion,
  ClarificationAnswer,
} from '@/lib/types'
import type { SMEFormValues } from '@/lib/validations/sme-schema'

type SMERosterManagerProps = {
  roster: SME[]
  questions: ClarificationQuestion[]
  answers: ClarificationAnswer[]
  questionCountBySME?: Map<string, number>
  reputationScores: ReputationScore[]
  onAddSME: (values: SMEFormValues) => Promise<SME | null>
  onUpdateSME: (id: string, values: SMEFormValues) => Promise<SME | null>
  onRemoveSME: (id: string) => Promise<boolean>
  onImportSMEs: () => void
  onContinue: () => void
  onFetchGraphData: () => Promise<KnowledgeGraphData | null>
  onFetchBragSheet: (smeId: string, from: string, to: string) => Promise<BragSheetData | null>
  onFetchReputationScores: () => Promise<void>
}

export function SMERosterManager({
  roster,
  questions,
  answers,
  questionCountBySME,
  reputationScores,
  onAddSME,
  onUpdateSME,
  onRemoveSME,
  onImportSMEs,
  onContinue,
  onFetchGraphData,
  onFetchBragSheet,
  onFetchReputationScores,
}: SMERosterManagerProps) {
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isImportOpen, setIsImportOpen] = useState(false)
  const [editingSME, setEditingSME] = useState<SME | null>(null)
  const [deletingSME, setDeletingSME] = useState<SME | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTab, setActiveTab] = useState('roster')
  const [graphData, setGraphData] = useState<KnowledgeGraphData | null>(null)

  // Fetch graph data when Graph tab is active
  useEffect(() => {
    if (activeTab === 'graph') {
      onFetchGraphData().then((data) => {
        if (data) setGraphData(data)
      })
    }
  }, [activeTab, onFetchGraphData])

  // Fetch reputation scores when Performance tab is active
  useEffect(() => {
    if (activeTab === 'performance') {
      onFetchReputationScores()
    }
  }, [activeTab, onFetchReputationScores])

  const reputationMap = new Map(reputationScores.map((s) => [s.smeId, s]))

  const filteredRoster = roster.filter((sme) => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      sme.name.toLowerCase().includes(query) ||
      sme.role.toLowerCase().includes(query) ||
      sme.expertiseDescription.toLowerCase().includes(query) ||
      sme.expertiseDomains.some((d) => d.toLowerCase().includes(query))
    )
  })

  const handleAdd = async (values: SMEFormValues) => {
    setIsSubmitting(true)
    const result = await onAddSME(values)
    setIsSubmitting(false)
    if (result) {
      setIsFormOpen(false)
    }
  }

  const handleEdit = async (values: SMEFormValues) => {
    if (!editingSME) return
    setIsSubmitting(true)
    const result = await onUpdateSME(editingSME.id, values)
    setIsSubmitting(false)
    if (result) {
      setEditingSME(null)
    }
  }

  const handleDelete = async () => {
    if (!deletingSME) return
    await onRemoveSME(deletingSME.id)
    setDeletingSME(null)
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Users className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">SME Roster</h2>
            <p className="text-xs text-muted-foreground">
              Configure subject matter experts who can answer clarification questions
            </p>
          </div>
          {roster.length > 0 && (
            <Badge variant="secondary" className="ml-2">
              {roster.length} {roster.length === 1 ? 'expert' : 'experts'}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setIsImportOpen(true)}
            className="gap-2"
          >
            <Upload className="h-4 w-4" />
            Import XLS
          </Button>
          <Button onClick={() => setIsFormOpen(true)} className="gap-2">
            <UserPlus className="h-4 w-4" />
            Add Expert
          </Button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b px-6 py-2">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="h-8">
            <TabsTrigger value="roster" className="text-xs">Roster</TabsTrigger>
            <TabsTrigger value="graph" className="text-xs">Knowledge Graph</TabsTrigger>
            <TabsTrigger value="performance" className="text-xs">Performance</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Tab Content */}
      {activeTab === 'roster' && (
        <>
          {/* Search */}
          {roster.length > 0 && (
            <div className="border-b px-6 py-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by name, role, or expertise..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
          )}

          {/* Roster Grid */}
          <ScrollArea className="h-0 flex-1">
            <div className="p-6">
              {roster.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                    <Users className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <h3 className="mt-4 text-lg font-medium">No experts added yet</h3>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                    Add subject matter experts who can answer clarification questions
                    about the legacy codebase. The AI will match questions to the
                    best-suited expert based on their expertise.
                  </p>
                  <Button
                    className="mt-4 gap-2"
                    onClick={() => setIsFormOpen(true)}
                  >
                    <UserPlus className="h-4 w-4" />
                    Add Your First Expert
                  </Button>
                </div>
              ) : filteredRoster.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  No experts match your search.
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                  {filteredRoster.map((sme) => (
                    <SMECard
                      key={sme.id}
                      sme={sme}
                      questionCount={questionCountBySME?.get(sme.id) || 0}
                      reputationScore={reputationMap.get(sme.id)}
                      onEdit={(s) => setEditingSME(s)}
                      onDelete={(s) => setDeletingSME(s)}
                    />
                  ))}
                </div>
              )}
            </div>
          </ScrollArea>
        </>
      )}

      {activeTab === 'graph' && (
        <div className="flex-1 overflow-hidden p-6">
          {graphData ? (
            <KnowledgeGraph data={graphData} />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <p className="text-sm">Loading knowledge graph...</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'performance' && (
        <div className="flex-1 overflow-hidden">
          <Tabs defaultValue="dashboard" className="h-full flex flex-col">
            <div className="border-b px-6 py-2">
              <TabsList className="h-8">
                <TabsTrigger value="dashboard" className="text-xs">Impact Dashboard</TabsTrigger>
                <TabsTrigger value="brag-sheet" className="text-xs">Brag Sheet</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="dashboard" className="flex-1 overflow-hidden px-6 py-4 mt-0">
              <ImpactDashboard
                roster={roster}
                reputationScores={reputationScores}
                questions={questions}
                answers={answers}
              />
            </TabsContent>
            <TabsContent value="brag-sheet" className="flex-1 overflow-hidden px-6 py-4 mt-0">
              <BragSheetViewer
                roster={roster}
                onFetchBragSheet={onFetchBragSheet}
              />
            </TabsContent>
          </Tabs>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between border-t px-6 py-4">
        <p className="text-xs text-muted-foreground">
          {roster.length > 0
            ? 'You can always come back to manage experts from the header.'
            : 'You can skip this step and add experts later.'}
        </p>
        <Button onClick={onContinue} size="lg" className="gap-2">
          Continue to Analysis
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Import Dialog */}
      <RosterImportDialog
        open={isImportOpen}
        onOpenChange={setIsImportOpen}
        onImportComplete={onImportSMEs}
      />

      {/* Add Form */}
      <SMEForm
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        onSubmit={handleAdd}
        isSubmitting={isSubmitting}
      />

      {/* Edit Form */}
      <SMEForm
        open={!!editingSME}
        onOpenChange={(open) => {
          if (!open) setEditingSME(null)
        }}
        onSubmit={handleEdit}
        initialData={editingSME}
        isSubmitting={isSubmitting}
      />

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deletingSME}
        onOpenChange={(open) => {
          if (!open) setDeletingSME(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Expert</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove{' '}
              <strong>{deletingSME?.name}</strong> from the roster? Their
              existing question assignments will not be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
