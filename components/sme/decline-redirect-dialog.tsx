'use client'

import { useState } from 'react'
import { UserX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { SME, ClarificationQuestion } from '@/lib/types'

type DeclineRedirectDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  question: ClarificationQuestion
  declinedSME: SME
  roster: SME[]
  onReassign: (questionId: string, newSmeId: string) => void
  onCreateReferral?: (referral: {
    fromSmeId: string
    toSmeId: string
    questionId: string
    reason?: string
  }) => void
}

export function DeclineRedirectDialog({
  open,
  onOpenChange,
  question,
  declinedSME,
  roster,
  onReassign,
  onCreateReferral,
}: DeclineRedirectDialogProps) {
  const [selectedSmeId, setSelectedSmeId] = useState<string>('')
  const [reason, setReason] = useState('')

  const availableSMEs = roster.filter((s) => s.id !== declinedSME.id)

  const handleReassign = () => {
    if (!selectedSmeId) return

    onCreateReferral?.({
      fromSmeId: declinedSME.id,
      toSmeId: selectedSmeId,
      questionId: question.id,
      reason: reason.trim() || undefined,
    })

    onReassign(question.id, selectedSmeId)
    setReason('')
    setSelectedSmeId('')
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserX className="h-5 w-5 text-amber-500" />
            Expert Declined — Referral Required
          </DialogTitle>
          <DialogDescription>
            Select another expert to refer this question to. Referrals build the
            knowledge graph and help route future questions.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-md bg-amber-50 p-3 dark:bg-amber-950">
            <p className="text-sm text-amber-800 dark:text-amber-200">
              <strong>{declinedSME.name}</strong> has declined this question and
              must refer it to another expert.
            </p>
          </div>

          <div className="rounded-md bg-muted p-3">
            <p className="text-xs font-medium text-muted-foreground">
              Question:
            </p>
            <p className="text-sm">{question.questionText}</p>
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-medium">
              Refer to another expert <span className="text-destructive">*</span>
            </Label>
            <Select value={selectedSmeId} onValueChange={setSelectedSmeId}>
              <SelectTrigger>
                <SelectValue placeholder="Select an expert..." />
              </SelectTrigger>
              <SelectContent>
                {availableSMEs.map((sme) => (
                  <SelectItem key={sme.id} value={sme.id}>
                    {sme.name} ({sme.role})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-medium">
              Reason for referral{' '}
              <span className="text-xs text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. This requires database expertise that Jane has..."
              rows={2}
            />
          </div>
        </div>

        <DialogFooter>
          <Button onClick={handleReassign} disabled={!selectedSmeId}>
            Refer &amp; Reassign
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
