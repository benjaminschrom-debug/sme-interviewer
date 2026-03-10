import type { ChannelAdapter } from './channel-adapter'
import type { SME, ClarificationQuestion, ChannelDeliveryResult } from '@/lib/types'

export class EmailAdapter implements ChannelAdapter {
  channel = 'email' as const

  async sendQuestion(
    sme: SME,
    question: ClarificationQuestion,
    context: { specContent: string; moduleName: string; existingContext?: string }
  ): Promise<ChannelDeliveryResult> {
    // Stub: simulate email delivery
    console.log(
      `[EMAIL STUB] Sending to ${sme.email}:`,
      `Subject: Clarification needed - ${context.moduleName}`,
      `Body: ${question.questionText}`
    )

    await new Promise((resolve) => setTimeout(resolve, 800))

    return {
      success: true,
      channel: 'email',
      messageId: `email-${Date.now()}`,
      deliveredAt: new Date().toISOString(),
    }
  }

  isAvailable(sme: SME): boolean {
    return !!sme.email
  }

  getDisplayInfo() {
    return {
      icon: 'Mail',
      label: 'Email',
      description: 'Send question via email. SME can reply directly.',
    }
  }
}
