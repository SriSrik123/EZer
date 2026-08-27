import { useState } from 'react'
import { Loader2, Send, Sparkles } from 'lucide-react'
import type { ChatMessage, UserSkill } from '../types/skill'
import { compileNaturalLanguageSkill, PuterUnavailableError } from '../lib/puter'
import { validateCompiledSkill } from '../lib/validation'
import { SkillIcon } from './SkillIcon'

interface SkillBuilderChatProps {
  onSkillCompiled: (skill: UserSkill) => void
}

interface DisplayMessage {
  role: 'user' | 'assistant'
  content: string
}

function newId(): string {
  return `skill-${crypto.randomUUID()}`
}

export function SkillBuilderChat({ onSkillCompiled }: SkillBuilderChatProps) {
  const [messages, setMessages] = useState<DisplayMessage[]>([
    {
      role: 'assistant',
      content:
        "Tell me what you'd like automated — e.g. \"alert me when my manager emails me about something urgent.\"",
    },
  ])
  const [input, setInput] = useState('')
  const [pendingSkill, setPendingSkill] = useState<UserSkill | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSend() {
    const prompt = input.trim()
    if (!prompt || loading) return

    setInput('')
    setError(null)
    const nextMessages = [...messages, { role: 'user' as const, content: prompt }]
    setMessages(nextMessages)
    setLoading(true)

    try {
      const history: ChatMessage[] = nextMessages.map((m) => ({ role: m.role, content: m.content }))
      const result = await compileNaturalLanguageSkill(prompt, history.slice(0, -1))

      if (result.kind === 'clarification') {
        setMessages((prev) => [...prev, { role: 'assistant', content: result.raw }])
        return
      }

      const parsed = validateCompiledSkill(JSON.parse(result.raw))
      if (!parsed.success) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content:
              "I generated a skill but it didn't pass validation. Could you rephrase or add more detail?",
          },
        ])
        setError(parsed.error.issues.map((i) => i.message).join('; '))
        return
      }

      const skill: UserSkill = {
        ...parsed.data,
        id: newId(),
        createdAt: new Date().toISOString(),
        isEnabled: true,
      }
      setPendingSkill(skill)
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: `Here's what I built: "${skill.title}". Save it to your library?` },
      ])
    } catch (err) {
      if (err instanceof PuterUnavailableError) {
        setError(err.message)
      } else if (err instanceof SyntaxError) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: "I couldn't parse that into a valid skill. Let's try again — could you describe it differently?" },
        ])
      } else {
        setError(err instanceof Error ? err.message : String(err))
      }
    } finally {
      setLoading(false)
    }
  }

  function confirmSave() {
    if (!pendingSkill) return
    onSkillCompiled(pendingSkill)
    setMessages((prev) => [...prev, { role: 'assistant', content: `Saved "${pendingSkill.title}" to your library.` }])
    setPendingSkill(null)
  }

  return (
    <div className="flex h-full flex-col">
      <div className="scrollbar-thin flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm ${
                m.role === 'user'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Compiling skill…
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </div>
        )}

        {pendingSkill && (
          <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-lg"
                style={{ backgroundColor: `${pendingSkill.colorScheme}1a`, color: pendingSkill.colorScheme }}
              >
                <SkillIcon name={pendingSkill.icon} className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {pendingSkill.title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{pendingSkill.description}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={confirmSave}
              className="mt-3 w-full rounded-xl bg-slate-900 py-2 text-sm font-medium text-white hover:bg-slate-700 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
            >
              Save to library
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 border-t border-slate-100 p-3 dark:border-slate-800">
        <Sparkles className="h-4 w-4 shrink-0 text-slate-300" />
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Describe the automation you want…"
          className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
        <button
          type="button"
          onClick={handleSend}
          disabled={loading || !input.trim()}
          className="rounded-xl bg-slate-900 p-2.5 text-white disabled:opacity-40 dark:bg-white dark:text-slate-900"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
