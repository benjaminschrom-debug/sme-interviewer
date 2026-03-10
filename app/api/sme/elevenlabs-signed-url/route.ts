import { NextResponse } from 'next/server'
import {
  hasElevenLabsKey,
  getElevenLabsApiKey,
  getElevenLabsAgentId,
} from '@/lib/ai/provider'

/**
 * GET /api/sme/elevenlabs-signed-url
 *
 * Generates a signed WebSocket URL for ElevenLabs Conversational AI.
 * The client uses this URL to establish a direct WebSocket connection
 * to the ElevenLabs agent without exposing the API key.
 *
 * The signed URL expires after 15 minutes, but an established
 * connection persists beyond that window.
 */
export async function GET() {
  if (!hasElevenLabsKey()) {
    return NextResponse.json(
      { error: 'ElevenLabs not configured' },
      { status: 501 }
    )
  }

  const agentId = getElevenLabsAgentId()
  if (!agentId) {
    return NextResponse.json(
      { error: 'ElevenLabs Agent ID not configured' },
      { status: 501 }
    )
  }

  const apiKey = getElevenLabsApiKey()
  if (!apiKey) {
    return NextResponse.json(
      { error: 'ElevenLabs API key not available' },
      { status: 501 }
    )
  }

  try {
    const response = await fetch(
      `https://api.elevenlabs.io/v1/convai/conversation/get_signed_url?agent_id=${agentId}`,
      {
        method: 'GET',
        headers: {
          'xi-api-key': apiKey,
        },
      }
    )

    if (!response.ok) {
      const text = await response.text()
      console.error('[elevenlabs] Failed to get signed URL:', response.status, text)
      return NextResponse.json(
        { error: 'Failed to get signed URL from ElevenLabs' },
        { status: 502 }
      )
    }

    const data = await response.json()
    return NextResponse.json({ signedUrl: data.signed_url })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[elevenlabs] Error getting signed URL:', message)
    return NextResponse.json(
      { error: 'Internal error getting signed URL' },
      { status: 500 }
    )
  }
}
