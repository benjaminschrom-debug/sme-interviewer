'use client'

import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Card, CardContent } from '@/components/ui/card'
import { AlertCircle } from 'lucide-react'
import { GapQuestionItem } from '@/components/sme/gap-question-item'
import type { Spec, SpecType, ClarificationQuestion, SME } from '@/lib/types'

type SpecViewerProps = {
  productSpec?: Spec
  technicalSpec?: Spec
  title?: string
  showGaps?: boolean
  questions?: ClarificationQuestion[]
  roster?: SME[]
  onRouteQuestion?: (gapText: string, specId: string, moduleId: string) => void
}

export function SpecViewer({
  productSpec,
  technicalSpec,
  title = 'Specifications',
  showGaps = true,
  questions,
  roster,
  onRouteQuestion,
}: SpecViewerProps) {
  const defaultTab = productSpec ? 'product' : 'technical'

  const findQuestionForGap = (gapText: string): ClarificationQuestion | undefined => {
    return questions?.find((q) => q.questionText === gapText)
  }

  const findSMEForQuestion = (question?: ClarificationQuestion): SME | undefined => {
    if (!question?.assignedSmeId || !roster) return undefined
    return roster.find((s) => s.id === question.assignedSmeId)
  }

  const renderSpec = (spec?: Spec) => {
    if (!spec) {
      return (
        <div className="flex h-full items-center justify-center text-muted-foreground">
          <p className="text-sm">No specification available</p>
        </div>
      )
    }

    return (
      <div className="space-y-4">
        {showGaps && spec.gaps && spec.gaps.length > 0 && (
          <Card className="border-orange-200 bg-orange-50 dark:border-orange-900 dark:bg-orange-950">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 shrink-0 text-orange-600 dark:text-orange-400" />
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-semibold text-orange-900 dark:text-orange-100">
                      Clarification Needed
                    </h4>
                    <Badge variant="secondary" className="text-xs">
                      {spec.gaps.length} {spec.gaps.length === 1 ? 'gap' : 'gaps'}
                    </Badge>
                  </div>
                  <ul className="space-y-1 text-sm text-orange-800 dark:text-orange-200">
                    {spec.gaps.map((gap, index) => {
                      const question = findQuestionForGap(gap)
                      const assignedSME = findSMEForQuestion(question)

                      return (
                        <GapQuestionItem
                          key={index}
                          gapText={gap}
                          question={question}
                          assignedSME={assignedSME}
                          onRoute={
                            onRouteQuestion
                              ? () => onRouteQuestion(gap, spec.id, spec.moduleId)
                              : undefined
                          }
                        />
                      )
                    })}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
        <div className="prose prose-sm dark:prose-invert max-w-none">
          <div className="whitespace-pre-wrap font-mono text-sm leading-relaxed">
            {spec.content}
          </div>
        </div>
      </div>
    )
  }

  if (!productSpec && !technicalSpec) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <p className="text-sm">Select a module to view specifications</p>
      </div>
    )
  }

  const currentSpec = productSpec || technicalSpec

  return (
    <div className="flex h-full flex-col">
      <div className="border-b px-6 py-4">
        <h2 className="text-lg font-semibold">{title}</h2>
      </div>
      <ScrollArea className="h-0 flex-1">
        <div className="p-6">{renderSpec(currentSpec)}</div>
      </ScrollArea>
    </div>
  )
}
