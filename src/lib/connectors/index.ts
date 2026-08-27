import type { EventSource } from '../../types/skill'
import type { ConnectorRegistry } from './types'
import { gmailConnector } from './gmail'
import { calendarConnector } from './calendar'
import { fitnessConnector } from './fitness'
import { weatherConnector } from './weather'
import { slackConnector } from './slack'

export const connectorRegistry: ConnectorRegistry = {
  gmail: gmailConnector,
  calendar: calendarConnector,
  fitness: fitnessConnector,
  weather: weatherConnector,
  slack: slackConnector,
}

export async function fetchFromProvider(
  provider: EventSource,
  filterCriteria?: Record<string, unknown>,
): Promise<unknown> {
  const connector = connectorRegistry[provider]
  if (!connector) {
    throw new Error(`No connector registered for provider "${provider}"`)
  }
  return connector(filterCriteria)
}

export { simulateLatency } from './types'
export type { Connector, ConnectorRegistry } from './types'
