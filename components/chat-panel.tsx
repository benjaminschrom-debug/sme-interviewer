'use client'

import React from "react"

import { useState } from 'react'
import { Send, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { Message } from '@/lib/types'

type ChatPanelProps = {
  messages: Message[]
  onSendMessage: (content: string) => void
  gapCount?: number
  isCollapsed?: boolean
  onToggleCollapse?: () => void
}

export function ChatPanel({
  messages,
  onSendMessage,
  gapCount = 0,
  isCollapsed = false,
  onToggleCollapse,
}: ChatPanelProps) {
  const [input, setInput] = useState('')

  const handleSend = () => {
    if (input.trim()) {
      onSendMessage(input.trim())
      setInput('')
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  if (isCollapsed) {
    return (
      <div className="flex h-full w-12 items-center justify-center border-l bg-muted/30">
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleCollapse}
          className="h-auto p-2"
        >
          <div className="flex flex-col items-center gap-1">
            <span className="[writing-mode:vertical-lr] text-xs font-medium">
              Chat
            </span>
            {gapCount > 0 && (
              <Badge
                variant="destructive"
                className="h-5 w-5 rounded-full p-0 text-xs"
              >
                {gapCount}
              </Badge>
            )}
          </div>
        </Button>
      </div>
    )
  }

  return (
    <div className="flex h-full w-96 flex-col border-l bg-card">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold">Context & Refinement</h3>
          {gapCount > 0 && (
            <Badge variant="secondary" className="text-xs">
              {gapCount} {gapCount === 1 ? 'gap' : 'gaps'}
            </Badge>
          )}
        </div>
        {onToggleCollapse && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={onToggleCollapse}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      <ScrollArea className="h-0 flex-1 p-4">
        <div className="space-y-4">
          {messages.map((message) => (
            <Card
              key={message.id}
              className={cn(
                'p-3',
                message.role === 'user' && 'bg-primary/5 border-primary/20',
                message.role === 'system' && 'bg-muted border-muted-foreground/20'
              )}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    {message.role === 'user'
                      ? 'You'
                      : message.role === 'system'
                        ? 'System'
                        : 'Assistant'}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {message.timestamp.toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="text-sm leading-relaxed">{message.content}</p>
              </div>
            </Card>
          ))}
        </div>
      </ScrollArea>

      <div className="border-t p-4">
        <div className="flex gap-2">
          <Textarea
            placeholder="Provide context or answer questions..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            className="min-h-[80px] resize-none"
          />
          <Button
            size="icon"
            onClick={handleSend}
            disabled={!input.trim()}
            className="shrink-0"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Press Enter to send, Shift+Enter for new line
        </p>
      </div>
    </div>
  )
}
