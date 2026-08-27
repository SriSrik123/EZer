import { z } from 'zod'

export const triggerTypeSchema = z.enum(['manual', 'interval', 'webhook', 'event'])

export const eventSourceSchema = z.enum(['gmail', 'calendar', 'fitness', 'weather', 'slack'])

export const skillTriggerSchema = z.object({
  type: triggerTypeSchema,
  intervalMinutes: z.number().positive().optional(),
  eventSource: eventSourceSchema.optional(),
  filterCriteria: z.record(z.string(), z.unknown()).optional(),
})

export const actionTypeSchema = z.enum([
  'fetch_data',
  'llm_process',
  'user_confirmation',
  'dispatch_notification',
])

export const modelTargetSchema = z.enum(['gemini-2.5-flash', 'claude-3-7-sonnet', 'gpt-4o'])

export const pipelineStepSchema = z.object({
  stepId: z.string().min(1),
  actionType: actionTypeSchema,
  provider: eventSourceSchema.optional(),
  endpoint: z.string().optional(),
  promptTemplate: z.string().optional(),
  modelTarget: modelTargetSchema.optional(),
  outputKey: z.string().min(1),
})

export const userSkillSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(80),
  description: z.string().min(1).max(280),
  icon: z.string().min(1),
  colorScheme: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'must be a hex color'),
  trigger: skillTriggerSchema,
  pipeline: z.array(pipelineStepSchema).min(1, 'pipeline must have at least one step'),
  createdAt: z.string(),
  isEnabled: z.boolean(),
  isPreset: z.boolean().optional(),
})

/** Shape the LLM is asked to emit: id/createdAt/isEnabled are assigned client-side after validation. */
export const compiledSkillSchema = userSkillSchema.omit({
  id: true,
  createdAt: true,
  isEnabled: true,
})

export type CompiledSkill = z.infer<typeof compiledSkillSchema>

export function validateCompiledSkill(data: unknown) {
  return compiledSkillSchema.safeParse(data)
}

export function validateUserSkill(data: unknown) {
  return userSkillSchema.safeParse(data)
}
