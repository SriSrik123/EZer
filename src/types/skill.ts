export type TriggerType = 'manual' | 'interval' | 'webhook' | 'event'

export type EventSource = 'gmail' | 'calendar' | 'fitness' | 'weather' | 'slack'

export interface SkillTrigger {
  type: TriggerType
  intervalMinutes?: number
  eventSource?: EventSource
  filterCriteria?: Record<string, unknown>
}

export type ActionType =
  | 'fetch_data'
  | 'llm_process'
  | 'user_confirmation'
  | 'dispatch_notification'

export type ModelTarget = 'gemini-2.5-flash' | 'claude-3-7-sonnet' | 'gpt-4o'

export interface PipelineStep {
  stepId: string
  actionType: ActionType
  provider?: EventSource
  endpoint?: string
  promptTemplate?: string
  modelTarget?: ModelTarget
  outputKey: string
}

export interface UserSkill {
  id: string
  title: string
  description: string
  icon: string
  colorScheme: string
  trigger: SkillTrigger
  pipeline: PipelineStep[]
  createdAt: string
  isEnabled: boolean
  isPreset?: boolean
}

/** Result of running a single pipeline step, keyed for the runtime trace view. */
export interface StepResult {
  stepId: string
  actionType: ActionType
  outputKey: string
  output: unknown
  startedAt: string
  finishedAt: string
  status: 'success' | 'error'
  error?: string
}

export interface SkillRunResult {
  skillId: string
  startedAt: string
  finishedAt: string
  steps: StepResult[]
  finalOutput: string
  status: 'success' | 'error'
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}
