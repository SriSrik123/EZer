import type { Connector } from './types'
import { simulateLatency } from './types'

/** Demo-mode connector standing in for a real Slack API connector in Phase 2. */
export const slackConnector: Connector = async () => {
  await simulateLatency()

  return {
    source: 'slack',
    demoMode: true,
    messages: [
      {
        channel: '#eng-alerts',
        from: 'deploy-bot',
        text: 'Deployment to prod succeeded (v2.4.1)',
        at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
      },
    ],
  }
}
