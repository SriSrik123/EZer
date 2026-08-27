import type { EventSource } from '../../types/skill'

/**
 * Deterministic data-fetch contract. Real Phase 2 connectors (Google OAuth,
 * Health Connect, etc.) implement this exact signature so the runtime never
 * has to change — only the registry entry in `index.ts` swaps out.
 */
export type Connector = (filterCriteria?: Record<string, unknown>) => Promise<unknown>

export type ConnectorRegistry = Record<EventSource, Connector>

export function simulateLatency(minMs = 250, maxMs = 700): Promise<void> {
  const delay = minMs + Math.random() * (maxMs - minMs)
  return new Promise((resolve) => setTimeout(resolve, delay))
}
