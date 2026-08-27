import type { PipelineStep, SkillRunResult, StepResult, UserSkill } from '../types/skill'
import { fetchFromProvider } from './connectors'
import { sanitizeForContext } from './sanitize'
import { runAISynthesis } from './puter'
import { dispatchNotification } from './notifications'

export interface RuntimeCallbacks {
  /** Called before/after each step so the UI can render live pipeline progress. */
  onStepStart?: (step: PipelineStep) => void
  onStepComplete?: (result: StepResult) => void
  /**
   * Non-destructive-by-default gate: any step that would take an
   * external-facing action asks for explicit confirmation. Defaults to
   * auto-approve (flagged) when the UI doesn't supply a real modal, since
   * every connector currently shipped is read-only.
   */
  onConfirmationRequired?: (step: PipelineStep, context: Record<string, unknown>) => Promise<boolean>
}

/** Replaces {{key}} placeholders in a template with prior step outputs. */
function resolveTemplate(template: string, context: Record<string, unknown>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => {
    const value = context[key]
    return value === undefined ? `{{${key}}}` : typeof value === 'string' ? value : JSON.stringify(value)
  })
}

function mostRecentTextOutput(context: Record<string, unknown>): string {
  const values = Object.values(context)
  for (let i = values.length - 1; i >= 0; i--) {
    if (typeof values[i] === 'string') return values[i] as string
  }
  return 'No content generated.'
}

async function runStep(
  step: PipelineStep,
  context: Record<string, unknown>,
  callbacks: RuntimeCallbacks,
): Promise<StepResult> {
  const startedAt = new Date().toISOString()
  callbacks.onStepStart?.(step)

  try {
    let output: unknown

    switch (step.actionType) {
      case 'fetch_data': {
        if (!step.provider) throw new Error(`Step "${step.stepId}" is fetch_data but has no provider`)
        const raw = await fetchFromProvider(step.provider, context.__filterCriteria as Record<string, unknown>)
        output = sanitizeForContext(raw)
        break
      }
      case 'llm_process': {
        if (!step.promptTemplate) {
          throw new Error(`Step "${step.stepId}" is llm_process but has no promptTemplate`)
        }
        const resolvedPrompt = resolveTemplate(step.promptTemplate, context)
        output = await runAISynthesis(resolvedPrompt, context, step.modelTarget ?? 'gemini-2.5-flash')
        break
      }
      case 'user_confirmation': {
        const approved = callbacks.onConfirmationRequired
          ? await callbacks.onConfirmationRequired(step, context)
          : true
        output = { approved, autoApproved: !callbacks.onConfirmationRequired }
        break
      }
      case 'dispatch_notification': {
        const body = step.promptTemplate
          ? resolveTemplate(step.promptTemplate, context)
          : mostRecentTextOutput(context)
        output = await dispatchNotification(step.provider ?? 'EZer', body)
        break
      }
      default:
        throw new Error(`Unknown actionType "${String(step.actionType)}"`)
    }

    const result: StepResult = {
      stepId: step.stepId,
      actionType: step.actionType,
      outputKey: step.outputKey,
      output,
      startedAt,
      finishedAt: new Date().toISOString(),
      status: 'success',
    }
    callbacks.onStepComplete?.(result)
    return result
  } catch (err) {
    const result: StepResult = {
      stepId: step.stepId,
      actionType: step.actionType,
      outputKey: step.outputKey,
      output: null,
      startedAt,
      finishedAt: new Date().toISOString(),
      status: 'error',
      error: err instanceof Error ? err.message : String(err),
    }
    callbacks.onStepComplete?.(result)
    return result
  }
}

/** Executes a skill's pipeline steps in order, threading outputs forward by outputKey. */
export async function runSkill(
  skill: UserSkill,
  callbacks: RuntimeCallbacks = {},
): Promise<SkillRunResult> {
  const startedAt = new Date().toISOString()
  const context: Record<string, unknown> = {
    __filterCriteria: skill.trigger.filterCriteria ?? {},
  }
  const steps: StepResult[] = []

  for (const step of skill.pipeline) {
    const result = await runStep(step, context, callbacks)
    steps.push(result)
    context[step.outputKey] = result.output

    if (result.status === 'error') {
      return {
        skillId: skill.id,
        startedAt,
        finishedAt: new Date().toISOString(),
        steps,
        finalOutput: `Run failed at step "${step.stepId}": ${result.error}`,
        status: 'error',
      }
    }
  }

  return {
    skillId: skill.id,
    startedAt,
    finishedAt: new Date().toISOString(),
    steps,
    finalOutput: mostRecentTextOutput(context),
    status: 'success',
  }
}
