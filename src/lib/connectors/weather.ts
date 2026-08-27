import type { Connector } from './types'
import { simulateLatency } from './types'

const CONDITIONS = ['Clear', 'Partly Cloudy', 'Overcast', 'Light Rain', 'Sunny'] as const

/** Demo-mode connector standing in for a real weather API in Phase 2. */
export const weatherConnector: Connector = async () => {
  await simulateLatency()

  const tempF = 58 + Math.round(Math.random() * 25)
  const condition = CONDITIONS[Math.floor(Math.random() * CONDITIONS.length)]

  return { source: 'weather', demoMode: true, tempF, condition }
}
