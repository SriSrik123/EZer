import type { ChatMessage } from '../types/skill'

/**
 * Minimal shape of the `window.puter` global injected by https://js.puter.com/v2/.
 * Puter.js is loaded as a plain script tag (see index.html) rather than an npm
 * package, since it brokers auth + inference directly from the browser.
 */
interface PuterChatOptions {
  model?: string
}

interface PuterChatResponse {
  message?: { content?: string }
  toString?: () => string
}

interface PuterGlobal {
  ai: {
    chat: (
      messages: ChatMessage[],
      options?: PuterChatOptions,
    ) => Promise<PuterChatResponse | string>
  }
}

declare global {
  interface Window {
    puter?: PuterGlobal
  }
}

export class PuterUnavailableError extends Error {
  constructor() {
    super(
      'Puter.js is not available in this environment. Check your network connection or ad blocker.',
    )
    this.name = 'PuterUnavailableError'
  }
}

const PUTER_LOAD_TIMEOUT_MS = 8000

/** Waits for the async-loaded js.puter.com script to attach window.puter. */
function waitForPuter(): Promise<PuterGlobal> {
  if (window.puter) return Promise.resolve(window.puter)

  return new Promise((resolve, reject) => {
    const start = Date.now()
    const interval = window.setInterval(() => {
      if (window.puter) {
        window.clearInterval(interval)
        resolve(window.puter)
      } else if (Date.now() - start > PUTER_LOAD_TIMEOUT_MS) {
        window.clearInterval(interval)
        reject(new PuterUnavailableError())
      }
    }, 100)
  })
}

function extractContent(response: PuterChatResponse | string): string {
  if (typeof response === 'string') return response
  if (response.message?.content) return response.message.content
  if (typeof response.toString === 'function') return response.toString()
  throw new Error('Unrecognized Puter.js chat response shape')
}

export async function puterChat(
  messages: ChatMessage[],
  model: string = 'claude-3-7-sonnet',
): Promise<string> {
  const puter = await waitForPuter()
  const response = await puter.ai.chat(messages, { model })
  return extractContent(response).trim()
}

const SKILL_COMPILER_SYSTEM_PROMPT = `You are the EZer Skill Compiler. Convert the user's request into a single valid JSON skill object.
Do NOT return Markdown code fences or commentary — return ONLY the raw JSON object, adhering exactly to this shape:
{
  "title": string (<=60 chars),
  "description": string (one sentence, <=200 chars),
  "icon": string (a Lucide icon name, e.g. "Mail", "Sun", "CalendarClock"),
  "colorScheme": string (a hex color like "#7c3aed"),
  "trigger": { "type": "manual" | "interval" | "event", "eventSource"?: "gmail" | "calendar" | "fitness" | "weather" | "slack", "intervalMinutes"?: number },
  "pipeline": [
    {
      "stepId": string,
      "actionType": "fetch_data" | "llm_process" | "dispatch_notification",
      "provider"?: "gmail" | "calendar" | "fitness" | "weather" | "slack",
      "modelTarget"?: "gemini-2.5-flash" | "claude-3-7-sonnet" | "gpt-4o",
      "promptTemplate"?: string,
      "outputKey": string
    }
  ]
}
Rules:
- Every "fetch_data" step must set "provider" to the data source it reads from.
- Every "llm_process" step must set "promptTemplate" describing what to do with prior step outputs, and "modelTarget".
- The final step should usually be "dispatch_notification" with outputKey "notification".
- If the user's request is missing information you need (e.g. which sender to watch, how often to run), ask exactly ONE short clarifying question in plain text instead of JSON. Only emit JSON once you have enough information.`

export interface CompileResult {
  kind: 'json' | 'clarification'
  raw: string
}

function looksLikeJson(text: string): boolean {
  const trimmed = text.trim()
  return trimmed.startsWith('{') && trimmed.endsWith('}')
}

/** Strips accidental markdown fences some models add despite instructions. */
function stripCodeFences(text: string): string {
  return text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim()
}

export async function compileNaturalLanguageSkill(
  prompt: string,
  history: ChatMessage[] = [],
): Promise<CompileResult> {
  const raw = await puterChat([
    { role: 'system', content: SKILL_COMPILER_SYSTEM_PROMPT },
    ...history,
    { role: 'user', content: prompt },
  ])

  const cleaned = stripCodeFences(raw)
  return looksLikeJson(cleaned) ? { kind: 'json', raw: cleaned } : { kind: 'clarification', raw }
}

const SYNTHESIS_SYSTEM_PROMPT =
  'You are an ultra-concise daily productivity synthesizer. Focus strictly on action items and high-signal insights. Use short bullet points. Never invent facts not present in the context data.'

export async function runAISynthesis(
  promptTemplate: string,
  injectedData: unknown,
  model: string = 'gemini-2.5-flash',
): Promise<string> {
  const fullPrompt = `${promptTemplate}\n\nContext Data:\n${JSON.stringify(injectedData, null, 2)}`

  return puterChat(
    [
      { role: 'system', content: SYNTHESIS_SYSTEM_PROMPT },
      { role: 'user', content: fullPrompt },
    ],
    model,
  )
}
