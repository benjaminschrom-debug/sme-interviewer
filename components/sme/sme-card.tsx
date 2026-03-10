'use client'

import { Mail, MessageSquare, Phone, Pencil, Trash2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { ReputationBadge } from './reputation-badge'
import type { SME, ReputationScore } from '@/lib/types'
import { expertiseDomainLabels, contactChannelLabels } from '@/lib/validations/sme-schema'

type SMECardProps = {
  sme: SME
  questionCount?: number
  reputationScore?: ReputationScore
  onEdit?: (sme: SME) => void
  onDelete?: (sme: SME) => void
}

export function SMECard({ sme, questionCount = 0, reputationScore, onEdit, onDelete }: SMECardProps) {
  const channelIcon = () => {
    switch (sme.preferredChannel) {
      case 'email':
        return <Mail className="h-3.5 w-3.5" />
      case 'slack':
      case 'teams':
        return <MessageSquare className="h-3.5 w-3.5" />
      case 'voice':
        return <Phone className="h-3.5 w-3.5" />
    }
  }

  return (
    <Card className="group relative">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold">{sme.name}</h3>
              {questionCount > 0 && (
                <Badge variant="secondary" className="text-xs">
                  {questionCount} {questionCount === 1 ? 'question' : 'questions'}
                </Badge>
              )}
              {reputationScore && <ReputationBadge score={reputationScore} />}
            </div>
            <p className="text-xs text-muted-foreground">{sme.role}</p>
            <p className="text-xs text-muted-foreground line-clamp-2">
              {sme.expertiseDescription}
            </p>
            <div className="flex flex-wrap gap-1">
              {sme.expertiseDomains.map((domain) => (
                <Badge key={domain} variant="outline" className="text-xs">
                  {expertiseDomainLabels[domain]}
                </Badge>
              ))}
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Mail className="h-3 w-3" />
                {sme.email}
              </span>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="flex items-center gap-1">
                      {channelIcon()}
                      {contactChannelLabels[sme.preferredChannel]}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>Preferred channel</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {onEdit && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => onEdit(sme)}
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            )}
            {onDelete && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-destructive"
                onClick={() => onDelete(sme)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
