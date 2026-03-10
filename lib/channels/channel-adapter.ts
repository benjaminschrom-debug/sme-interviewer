import type { SME, ClarificationQuestion, ChannelDeliveryResult, ContactChannel } from '@/lib/types'

export interface ChannelAdapter {
  channel: ContactChannel

  sendQuestion(
    sme: SME,
    question: ClarificationQuestion,
    context: { specContent: string; moduleName: string; existingContext?: string }
  ): Promise<ChannelDeliveryResult>

  isAvailable(sme: SME): boolean

  getDisplayInfo(): { icon: string; label: string; description: string }
}
