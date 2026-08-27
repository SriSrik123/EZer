import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, Loader2, X, XCircle } from 'lucide-react'
import type { PipelineStep, StepResult, UserSkill } from '../types/skill'
import { runSkill } from '../lib/runtime'
import { saveRunResult } from '../lib/db'
import { SkillIcon } from './SkillIcon'

interface SkillRunModalProps {
  skill: UserSkill
  onClose: () => void
}

const ACTION_LABELS: Record<PipelineStep['actionType'], string> = {
  fetch_data: 'Fetching data',
  llm_process: 'AI processing',
  user_confirmation: 'Confirmation',
  dispatch_notification: 'Dispatching notification',
}

export function SkillRunModal({ skill, onClose }: SkillRunModalProps) {
  const [steps, setSteps] = useState<Map<string, StepResult | 'running'>>(new Map())
  const [finalOutput, setFinalOutput] = useState<string | null>(null)
  const [status, setStatus] = useState<'running' | 'success' | 'error'>('running')
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true

    async function execute() {
      const result = await runSkill(skill, {
        onStepStart: (step) => {
          setSteps((prev) => new Map(prev).set(step.stepId, 'running'))
        },
        onStepComplete: (stepResult) => {
          setSteps((prev) => new Map(prev).set(stepResult.stepId, stepResult))
        },
      })
      await saveRunResult(result)
      setFinalOutput(result.finalOutput)
      setStatus(result.status)
    }

    execute()
  }, [skill])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl bg-white shadow-xl dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 p-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-lg"
              style={{ backgroundColor: `${skill.colorScheme}1a`, color: skill.colorScheme }}
            >
              <SkillIcon name={skill.icon} className="h-5 w-5" />
            </div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{skill.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="scrollbar-thin flex-1 overflow-y-auto p-4">
          <ol className="space-y-2">
            {skill.pipeline.map((step) => {
              const entry = steps.get(step.stepId)
              const isRunning = entry === 'running'
              const result = entry && entry !== 'running' ? entry : null
              return (
                <li
                  key={step.stepId}
                  className="flex items-center gap-3 rounded-lg border border-slate-100 px-3 py-2 text-sm dark:border-slate-800"
                >
                  {isRunning && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-slate-400" />}
                  {result?.status === 'success' && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  )}
                  {result?.status === 'error' && <XCircle className="h-4 w-4 shrink-0 text-red-500" />}
                  {!entry && <div className="h-4 w-4 shrink-0 rounded-full border border-slate-200 dark:border-slate-700" />}
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-700 dark:text-slate-200">
                      {ACTION_LABELS[step.actionType]}
                    </p>
                    {result?.status === 'error' && (
                      <p className="truncate text-xs text-red-500">{result.error}</p>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>

          {finalOutput && (
            <div
              className={`mt-4 rounded-xl border p-4 text-sm whitespace-pre-wrap ${
                status === 'error'
                  ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300'
                  : 'border-slate-100 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200'
              }`}
            >
              {finalOutput}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
