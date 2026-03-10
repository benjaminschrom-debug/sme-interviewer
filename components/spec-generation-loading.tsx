'use client'

import { useEffect, useState } from 'react'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

type Step = {
  id: string
  label: string
  duration: number
}

const steps: Step[] = [
  { id: 'upload', label: 'Processing uploaded files', duration: 1000 },
  { id: 'structure', label: 'Analyzing codebase structure', duration: 1500 },
  { id: 'dependencies', label: 'Mapping dependencies and imports', duration: 1200 },
  { id: 'architecture', label: 'Understanding system architecture', duration: 1800 },
  { id: 'product', label: 'Generating product specifications', duration: 1500 },
  { id: 'technical', label: 'Generating technical specifications', duration: 2000 },
]

type SpecGenerationLoadingProps = {
  onComplete: () => void
}

export function SpecGenerationLoading({ onComplete }: SpecGenerationLoadingProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0)

  useEffect(() => {
    if (currentStepIndex >= steps.length) {
      const timer = setTimeout(onComplete, 500)
      return () => clearTimeout(timer)
    }

    const currentStep = steps[currentStepIndex]
    const timer = setTimeout(() => {
      setCurrentStepIndex((prev) => prev + 1)
    }, currentStep.duration)

    return () => clearTimeout(timer)
  }, [currentStepIndex, onComplete])

  return (
    <div className="flex h-full items-center justify-center bg-muted/30 p-8">
      <div className="w-full max-w-2xl">
        <div className="mb-12 text-center">
          <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
          <h2 className="mb-2 text-2xl font-bold">
            Analyzing Your Codebase
          </h2>
          <p className="text-muted-foreground">
            This may take a few moments while we process your files
          </p>
        </div>

        <div className="space-y-4 rounded-lg border bg-card p-6">
          {steps.map((step, index) => {
            const isComplete = index < currentStepIndex
            const isCurrent = index === currentStepIndex
            const isPending = index > currentStepIndex

            return (
              <div key={step.id} className="flex items-center gap-4">
                <div
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors',
                    isComplete && 'bg-primary text-primary-foreground',
                    isCurrent && 'bg-primary/20',
                    isPending && 'bg-muted'
                  )}
                >
                  {isComplete ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : isCurrent ? (
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      {index + 1}
                    </span>
                  )}
                </div>
                <div className="flex-1">
                  <p
                    className={cn(
                      'text-sm font-medium transition-colors',
                      isComplete && 'text-muted-foreground',
                      isCurrent && 'text-foreground',
                      isPending && 'text-muted-foreground'
                    )}
                  >
                    {step.label}
                  </p>
                </div>
              </div>
            )
          })}
        </div>

        <div className="mt-6 text-center text-sm text-muted-foreground">
          Step {Math.min(currentStepIndex + 1, steps.length)} of {steps.length}
        </div>
      </div>
    </div>
  )
}
