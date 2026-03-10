import { createOpenAI } from '@ai-sdk/openai'
import { createAnthropic } from '@ai-sdk/anthropic'
import { readFileSync } from 'fs'
import { join } from 'path'

/**
 * Manually parse .env.local at runtime to bypass Turbopack's compile-time
 * inlining of process.env references. Turbopack replaces both
 * `process.env.KEY` and `process.env[key]` with their compile-time values,
 * which are empty if the env wasn't loaded when the module was first compiled.
 *
 * This approach reads the .env.local file directly via fs.readFileSync,
 * which Turbopack cannot inline.
 */
let _envCache: Record<string, string> | null = null

function loadEnvFile(): Record<string, string> {
  if (_envCache) return _envCache

  _envCache = {}

  const envFiles = ['.env', '.env.local']
  for (const file of envFiles) {
    try {
      const filePath = join(process.cwd(), file)
      const content = readFileSync(filePath, 'utf-8')
      for (const line of content.split('\n')) {
        const trimmed = line.trim()
        if (!trimmed || trimmed.startsWith('#')) continue
        const eqIndex = trimmed.indexOf('=')
        if (eqIndex === -1) continue
        const key = trimmed.slice(0, eqIndex).trim()
        let value = trimmed.slice(eqIndex + 1).trim()
        // Strip surrounding quotes
        if ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))) {
          value = value.slice(1, -1)
        }
        _envCache[key] = value
      }
    } catch {
      // File doesn't exist, skip
    }
  }

  return _envCache
}

/**
 * Get an environment variable value, checking our manually-parsed file first,
 * then falling back to process.env for runtime-injected vars.
 */
function env(key: string): string | undefined {
  const fileEnv = loadEnvFile()
  const value = fileEnv[key]
  if (value) return value
  // Fallback to process.env for vars set in the shell
  // Use bracket notation as a best-effort (may still be inlined by Turbopack)
  return process.env[key] || undefined
}

function getProviderName(): string {
  return env('AI_PROVIDER') || 'openai'
}

function getProvider() {
  switch (getProviderName()) {
    case 'anthropic':
      return createAnthropic({
        apiKey: env('ANTHROPIC_API_KEY'),
        baseURL: 'https://api.anthropic.com/v1',
      })
    case 'openai':
    default:
      return createOpenAI({
        apiKey: env('OPENAI_API_KEY'),
      })
  }
}

export function getModel() {
  const provider = getProvider()
  switch (getProviderName()) {
    case 'anthropic':
      return provider(env('AI_MODEL') || 'claude-sonnet-4-5')
    case 'openai':
    default:
      return provider(env('AI_MODEL') || 'gpt-4o')
  }
}

/**
 * Returns a fast, lightweight model for the SME matching/ranking task.
 * Ranking a short list of candidate profiles doesn't need a frontier model —
 * mini/haiku variants are 5–10× faster with negligible accuracy difference.
 * Respects the AI_MATCH_MODEL env var for override; falls back to mini/haiku defaults.
 */
export function getMatchingModel() {
  const provider = getProvider()
  const override = env('AI_MATCH_MODEL')
  switch (getProviderName()) {
    case 'anthropic':
      return provider(override || 'claude-haiku-4-5')
    case 'openai':
    default:
      return provider(override || 'gpt-4o-mini')
  }
}

/** Check if an AI API key is configured for the current provider. */
export function hasApiKey(): boolean {
  const provider = getProviderName()
  if (provider === 'anthropic') {
    const key = env('ANTHROPIC_API_KEY')
    return !!(key && key.length > 10)
  }
  const key = env('OPENAI_API_KEY')
  return !!(key && key.length > 10)
}

// --- ElevenLabs Conversational AI helpers ---

/** Check if ElevenLabs Conversational AI is configured. */
export function hasElevenLabsKey(): boolean {
  const key = env('ELEVENLABS_API_KEY')
  return !!(key && key.length > 5)
}

/** Get the ElevenLabs API key. */
export function getElevenLabsApiKey(): string | undefined {
  return env('ELEVENLABS_API_KEY')
}

/** Get the ElevenLabs Agent ID. */
export function getElevenLabsAgentId(): string | undefined {
  return env('ELEVENLABS_AGENT_ID')
}
