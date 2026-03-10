import type { ChannelAdapter } from './channel-adapter'
import type { SME, ClarificationQuestion, ChannelDeliveryResult } from '@/lib/types'

export class SlackAdapter implements ChannelAdapter {
  channel = 'slack' as const

  async sendQuestion(
    sme: SME,
    question: ClarificationQuestion,
    context: { specContent: string; moduleName: string; existingContext?: string }
  ): Promise<ChannelDeliveryResult> {
    // Stub: simulate Slack DM delivery
    console.log(
      `[SLACK STUB] Sending DM to @${sme.slackUsername}:`,
      `Module: ${context.moduleName}`,
      `Question: ${question.questionText}`
    )

    await new Promise((resolve) => setTimeout(resolve, 600))

    return {
      success: true,
      channel: 'slack',
      messageId: `slack-${Date.now()}`,
      deliveredAt: new Date().toISOString(),
    }
  }

  isAvailable(sme: SME): boolean {
    return !!sme.slackUsername
  }

  getDisplayInfo() {
    return {
      icon: 'MessageSquare',
      label: 'Slack',
      description: 'Send question as a Slack direct message.',
    }
  }
}
