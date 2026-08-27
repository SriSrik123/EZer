import type { Connector } from './types'
import { simulateLatency } from './types'

/** Demo-mode connector standing in for Apple Health / Health Connect in Phase 2. */
export const fitnessConnector: Connector = async () => {
  await simulateLatency()

  const sleepHours = 5.5 + Math.random() * 3
  const restingHeartRate = 52 + Math.round(Math.random() * 12)
  const sleepScore = Math.round(Math.min(100, (sleepHours / 8) * 100 - (restingHeartRate - 55)))
  const recoveryStatus = sleepScore >= 75 ? 'green' : sleepScore >= 55 ? 'yellow' : 'red'

  return {
    source: 'fitness',
    demoMode: true,
    sleepHours: Number(sleepHours.toFixed(1)),
    sleepScore,
    restingHeartRate,
    recoveryStatus,
  }
}
