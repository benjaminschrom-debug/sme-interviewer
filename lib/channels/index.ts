import type { ContactChannel } from '@/lib/types'
import type { ChannelAdapter } from './channel-adapter'
import { EmailAdapter } from './email-adapter'
import { SlackAdapter } from './slack-adapter'
import { TeamsAdapter } from './teams-adapter'
import { VoiceAdapter } from './voice-adapter'

export function getChannelAdapter(channel: ContactChannel): ChannelAdapter {
  switch (channel) {
    case 'email':
      return new EmailAdapter()
    case 'slack':
      return new SlackAdapter()
    case 'teams':
      return new TeamsAdapter()
    case 'voice':
      return new VoiceAdapter()
  }
}

export { type ChannelAdapter } from './channel-adapter'
