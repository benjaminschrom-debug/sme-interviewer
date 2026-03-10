import type { ChannelAdapter } from './channel-adapter'
import type { SME, ClarificationQuestion, ChannelDeliveryResult } from '@/lib/types'

export class VoiceAdapter implements ChannelAdapter {
  channel = 'voice' as const

  async sendQuestion(
    sme: SME,
    question: ClarificationQuestion,
    context: { specContent: string; moduleName: string; existingContext?: string }
  ): Promise<ChannelDeliveryResult> {
    // Stub: voice interview is triggered via the UI dialog
    // This adapter signals that the voice interview should be opened
    console.log(
      `[VOICE STUB] Voice interview requested with ${sme.name}:`,
      `Module: ${context.moduleName}`,
      `Question: ${question.questionText}`
    )

    await new Promise((resolve) => setTimeout(resolve, 300))

    return {
      success: true,
      channel: 'voice',
      messageId: `voice-${Date.now()}`,
      deliveredAt: new Date().toISOString(),
    }
  }

  isAvailable(sme: SME): boolean {
    return !!sme.phone || true // Voice can always fall back to browser-based
  }

  getDisplayInfo() {
    return {
      icon: 'Phone',
      label: 'Voice Interview',
      description:
        'Start an AI-powered voice interview. Uses browser speech APIs or text fallback.',
    }
  }
}
