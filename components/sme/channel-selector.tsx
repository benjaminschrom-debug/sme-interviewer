'use client'

import { Mail, MessageSquare, Phone } from 'lucide-react'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import type { ContactChannel, SME } from '@/lib/types'

type ChannelSelectorProps = {
  value: ContactChannel
  onValueChange: (channel: ContactChannel) => void
  sme: SME
}

const channels: {
  value: ContactChannel
  label: string
  icon: typeof Mail
  getAvailable: (sme: SME) => boolean
  getDetail: (sme: SME) => string
}[] = [
  {
    value: 'email',
    label: 'Email',
    icon: Mail,
    getAvailable: (sme) => !!sme.email,
    getDetail: (sme) => sme.email,
  },
  {
    value: 'slack',
    label: 'Slack',
    icon: MessageSquare,
    getAvailable: (sme) => !!sme.slackUsername,
    getDetail: (sme) => sme.slackUsername ? `@${sme.slackUsername}` : '',
  },
  {
    value: 'teams',
    label: 'Teams',
    icon: MessageSquare,
    getAvailable: (sme) => !!sme.teamsUsername,
    getDetail: (sme) => sme.teamsUsername || '',
  },
  {
    value: 'voice',
    label: 'Voice Interview',
    icon: Phone,
    getAvailable: () => true,
    getDetail: (sme) => sme.phone || 'Browser-based',
  },
]

export function ChannelSelector({
  value,
  onValueChange,
  sme,
}: ChannelSelectorProps) {
  return (
    <RadioGroup
      value={value}
      onValueChange={(v) => onValueChange(v as ContactChannel)}
      className="space-y-2"
    >
      {channels.map((channel) => {
        const available = channel.getAvailable(sme)
        const detail = channel.getDetail(sme)
        const Icon = channel.icon

        return (
          <div
            key={channel.value}
            className={`flex items-center gap-3 rounded-md border p-3 ${
              !available ? 'opacity-50' : ''
            }`}
          >
            <RadioGroupItem
              value={channel.value}
              id={`channel-${channel.value}`}
              disabled={!available}
            />
            <Label
              htmlFor={`channel-${channel.value}`}
              className="flex flex-1 items-center gap-2 text-sm font-normal"
            >
              <Icon className="h-4 w-4 text-muted-foreground" />
              <span>{channel.label}</span>
              {sme.preferredChannel === channel.value && (
                <Badge variant="secondary" className="text-xs">
                  Preferred
                </Badge>
              )}
            </Label>
            {detail && available && (
              <span className="text-xs text-muted-foreground">{detail}</span>
            )}
            {!available && (
              <span className="text-xs text-muted-foreground">Not configured</span>
            )}
          </div>
        )
      })}
    </RadioGroup>
  )
}
