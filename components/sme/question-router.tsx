'use client'

import { useState, useEffect, useRef } from 'react'
import { Loader2, Send, AlertTriangle, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { SMEMatchIndicator } from './sme-match-indicator'
import { ChannelSelector } from './channel-selector'
import type { SME, SMEMatchScore, ContactChannel } from '@/lib/types'

type QuestionRouterProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  questionText: string
  specId: string
  moduleId: string
  moduleName: string
  specContent: string
  roster: SME[]
  onMatchSME: (params: {
    questionText: string
    specContent?: string
    moduleId?: string
    moduleName?: string
  }) => Promise<SMEMatchScore[] | null>
  onSend: (params: {
    questionText: string
    smeId: string
    channel: ContactChannel
    specId: string
    moduleId: string
  }) => Promise<void>
}

export function QuestionRouter({
  open,
  onOpenChange,
  questionText,
  specId,
  moduleId,
  moduleName,
  specContent,
  roster,
  onMatchSME,
  onSend,
}: QuestionRouterProps) {
  const [rankings, setRankings] = useState<SMEMatchScore[]>([])
  const [isMatching, setIsMatching] = useState(false)
  const [matchError, setMatchError] = useState(false)
  const [selectedSmeId, setSelectedSmeId] = useState<string | null>(null)
  const [selectedChannel, setSelectedChannel] = useState<ContactChannel>('email')
  const [isSending, setIsSending] = useState(false)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const skipMatching = () => {
    setIsMatching(false)
    setMatchError(true)
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
  }

  useEffect(() => {
    if (open && roster.length > 0) {
      setIsMatching(true)
      setMatchError(false)
      setRankings([])
      setSelectedSmeId(null)

      // Timeout: fall back to manual selection after 60 seconds
      timeoutRef.current = setTimeout(() => {
        setIsMatching((current) => {
          if (current) {
            setMatchError(true)
            return false
          }
          return current
        })
      }, 60000)

      onMatchSME({
        questionText,
        specContent,
        moduleId,
        moduleName,
      })
        .then((result) => {
          if (timeoutRef.current) clearTimeout(timeoutRef.current)
          setIsMatching(false)
          if (result && result.length > 0) {
            setRankings(result)
            // Auto-select first non-overloaded SME, or fall back to top
            const preferred = result.find((r) => !r.overloaded) || result[0]
            setSelectedSmeId(preferred.smeId)
            const topSME = roster.find((s) => s.id === preferred.smeId)
            if (topSME) {
              setSelectedChannel(topSME.preferredChannel)
            }
          } else {
            // API returned null or empty — show manual selection
            setMatchError(true)
          }
        })
        .catch(() => {
          if (timeoutRef.current) clearTimeout(timeoutRef.current)
          setIsMatching(false)
          setMatchError(true)
        })
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
        timeoutRef.current = null
      }
    }
  }, [open, roster, questionText, specContent, moduleId, moduleName, onMatchSME])

  const selectedSME = roster.find((s) => s.id === selectedSmeId)

  const handleSend = async () => {
    if (!selectedSmeId) return
    setIsSending(true)
    await onSend({
      questionText,
      smeId: selectedSmeId,
      channel: selectedChannel,
      specId,
      moduleId,
    })
    setIsSending(false)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] flex flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle>Route Question to Expert</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 min-h-0">
          {/* Question */}
          <div className="rounded-md bg-muted p-3">
            <p className="text-sm font-medium">Question:</p>
            <p className="text-sm text-muted-foreground">{questionText}</p>
          </div>

          {/* AI Matching */}
          <div>
            <p className="mb-2 text-sm font-medium">
              {rankings.length > 0 ? 'AI-Recommended Experts:' : 'Select an Expert:'}
            </p>
            {isMatching ? (
              <div className="flex flex-col items-center justify-center py-6 gap-3">
                <div className="flex items-center">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  <span className="ml-2 text-sm text-muted-foreground">
                    Matching experts...
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs text-muted-foreground hover:text-foreground"
                  onClick={skipMatching}
                >
                  <Users className="h-3.5 w-3.5 mr-1.5" />
                  Skip — Select manually
                </Button>
              </div>
            ) : roster.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No experts in the roster. Add experts first.
              </p>
            ) : rankings.length === 0 ? (
              /* Fallback: manual selection when AI matching returns no results */
              <div className="space-y-2">
                {matchError && (
                  <div className="flex items-center gap-2 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 px-3 py-2 mb-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                    <p className="text-xs text-amber-700 dark:text-amber-400">
                      AI matching unavailable. Select an expert manually from the list below.
                    </p>
                  </div>
                )}
                {roster.map((smeItem) => (
                  <Card
                    key={smeItem.id}
                    className={`cursor-pointer transition-colors ${
                      selectedSmeId === smeItem.id
                        ? 'border-primary bg-primary/5'
                        : 'hover:bg-muted/50'
                    }`}
                    onClick={() => {
                      setSelectedSmeId(smeItem.id)
                      setSelectedChannel(smeItem.preferredChannel)
                    }}
                  >
                    <CardContent className="flex items-center justify-between p-3">
                      <div className="space-y-0.5">
                        <p className="text-sm font-medium">{smeItem.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {smeItem.role}
                        </p>
                        {smeItem.domains && smeItem.domains.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {smeItem.domains.map((d) => (
                              <Badge key={d} variant="secondary" className="text-[10px] px-1.5 py-0">
                                {d}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {rankings.map((rank) => {
                  const sme = roster.find((s) => s.id === rank.smeId)
                  if (!sme) return null
                  return (
                    <Card
                      key={rank.smeId}
                      className={`cursor-pointer transition-colors ${
                        selectedSmeId === rank.smeId
                          ? 'border-primary bg-primary/5'
                          : 'hover:bg-muted/50'
                      }`}
                      onClick={() => {
                        setSelectedSmeId(rank.smeId)
                        setSelectedChannel(sme.preferredChannel)
                      }}
                    >
                      <CardContent className="flex items-center justify-between p-3">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium">{sme.name}</p>
                            {rank.overloaded && (
                              <Badge variant="outline" className="text-xs text-amber-600 border-amber-300 gap-1">
                                <AlertTriangle className="h-3 w-3" />
                                Busy
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {sme.role}
                          </p>
                        </div>
                        <SMEMatchIndicator
                          score={rank.score}
                          reasoning={rank.reasoning}
                        />
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}
          </div>

          {/* Channel Selection */}
          {selectedSME && (
            <>
              <Separator />
              <div>
                <p className="mb-2 text-sm font-medium">Delivery Channel:</p>
                <ChannelSelector
                  value={selectedChannel}
                  onValueChange={setSelectedChannel}
                  sme={selectedSME}
                />
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSend}
            disabled={!selectedSmeId || isSending}
            className="gap-2"
          >
            {isSending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Send Question
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
