import { useState } from 'react'
import { Settings, Sparkles, X, Zap } from 'lucide-react'
import type { UserSkill } from './types/skill'
import { useSkills } from './hooks/useSkills'
import { SkillLibrary } from './components/SkillLibrary'
import { SkillRunModal } from './components/SkillRunModal'
import { SkillBuilderChat } from './components/SkillBuilderChat'
import { SettingsPage } from './components/SettingsPage'

type View = 'library' | 'settings'

function App() {
  const { skills, loading, saveSkill, removeSkill, toggleSkill } = useSkills()
  const [runningSkill, setRunningSkill] = useState<UserSkill | null>(null)
  const [builderOpen, setBuilderOpen] = useState(false)
  const [view, setView] = useState<View>('library')

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white">
              <Zap className="h-4.5 w-4.5" />
            </div>
            <span className="text-lg font-semibold tracking-tight">EZer</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setView(view === 'settings' ? 'library' : 'settings')}
              title="Settings"
              className={`rounded-xl p-2.5 ${
                view === 'settings'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              <Settings className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setBuilderOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-700 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
            >
              <Sparkles className="h-4 w-4" />
              AI Builder
            </button>
          </div>
        </div>
      </header>

      {view === 'settings' ? (
        <SettingsPage onClose={() => setView('library')} />
      ) : (
        <main className="mx-auto max-w-5xl px-4 py-6">
          <div className="mb-4">
            <h1 className="text-xl font-semibold">Your Skills</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              One-tap automations, synthesized by AI. No API keys, no setup.
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-40 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900"
                />
              ))}
            </div>
          ) : (
            <SkillLibrary
              skills={skills}
              onRun={setRunningSkill}
              onToggle={toggleSkill}
              onDelete={removeSkill}
            />
          )}
        </main>
      )}

      {runningSkill && (
        <SkillRunModal skill={runningSkill} onClose={() => setRunningSkill(null)} />
      )}

      {builderOpen && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl dark:bg-slate-950">
            <div className="flex items-center justify-between border-b border-slate-100 p-4 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-violet-500" />
                <h2 className="text-sm font-semibold">AI Skill Builder</h2>
              </div>
              <button
                type="button"
                onClick={() => setBuilderOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <SkillBuilderChat
                onSkillCompiled={async (skill) => {
                  await saveSkill(skill)
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
