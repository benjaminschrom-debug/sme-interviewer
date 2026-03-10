import type { ChannelAdapter } from './channel-adapter'
import type { SME, ClarificationQuestion, ChannelDeliveryResult } from '@/lib/types'

export class TeamsAdapter implements ChannelAdapter {
  channel = 'teams' as const

  async sendQuestion(
    sme: SME,
    question: ClarificationQuestion,
    context: { specContent: string; moduleName: string; existingContext?: string }
  ): Promise<ChannelDeliveryResult> {
    // Stub: simulate Teams message delivery
    console.log(
      `[TEAMS STUB] Sending message to ${sme.teamsUsername}:`,
      `Module: ${context.moduleName}`,
      `Question: ${question.questionText}`
    )

    await new Promise((resolve) => setTimeout(resolve, 700))

    return {
      success: true,
      channel: 'teams',
      messageId: `teams-${Date.now()}`,
      deliveredAt: new Date().toISOString(),
    }
  }

  isAvailable(sme: SME): boolean {
    return !!sme.teamsUsername
  }

  getDisplayInfo() {
    return {
      icon: 'MessageSquare',
      label: 'Teams',
      description: 'Send question as a Microsoft Teams message.',
    }
  }
}
