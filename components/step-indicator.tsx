'use client';

import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Phase } from '@/lib/types'

type Step = {
  number: number
  title: string
  status: 'completed' | 'active' | 'upcoming'
  phase: Phase
}

type StepIndicatorProps = {
  currentStep: Phase
  onStepClick: (phase: Phase) => void
}

export function StepIndicator({ currentStep, onStepClick }: StepIndicatorProps) {
  const steps: Step[] = [
    {
      number: 1,
      title: 'Analyze Legacy',
      status: currentStep === 'legacy' ? 'active' : 'completed',
      phase: 'legacy',
    },
    {
      number: 2,
      title: 'Plan Rewrite',
      status: currentStep === 'rewrite' ? 'active' : 'upcoming',
      phase: 'rewrite',
    },
  ]

  return (
    <div className="flex items-center gap-2">
      {steps.map((step, index) => (
        <div key={step.number} className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onStepClick(step.phase)}
            disabled={step.status === 'upcoming'}
            className={cn(
              'flex items-center gap-3 rounded-lg px-2 py-1 transition-colors',
              step.status !== 'upcoming' &&
                'cursor-pointer hover:bg-accent',
              step.status === 'upcoming' && 'cursor-not-allowed opacity-50'
            )}
          >
            <div
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition-colors',
                step.status === 'completed' &&
                  'bg-primary text-primary-foreground',
                step.status === 'active' &&
                  'bg-primary text-primary-foreground ring-4 ring-primary/20',
                step.status === 'upcoming' && 'bg-muted text-muted-foreground'
              )}
            >
              {step.status === 'completed' ? (
                <Check className="h-4 w-4" />
              ) : (
                step.number
              )}
            </div>
            <span
              className={cn(
                'text-sm font-medium',
                step.status === 'active' && 'text-foreground',
                step.status === 'completed' && 'text-muted-foreground',
                step.status === 'upcoming' && 'text-muted-foreground'
              )}
            >
              {step.title}
            </span>
          </button>
          {index < steps.length - 1 && (
            <div
              className={cn(
                'mx-2 h-0.5 w-12 transition-colors',
                step.status === 'completed' ? 'bg-primary' : 'bg-border'
              )}
            />
          )}
        </div>
      ))}
    </div>
  )
}
