import type { Connector } from './types'
import { simulateLatency } from './types'
import { getValidGoogleAccessToken } from '../googleAuth'
import { fetchRealCalendar } from './calendarReal'

function hoursFromNow(h: number): string {
  return new Date(Date.now() + 1000 * 60 * 60 * h).toISOString()
}

const DEMO_EVENTS = [
  {
    id: 'ev-1',
    title: '1:1 with Marcus',
    start: hoursFromNow(0.25),
    end: hoursFromNow(0.75),
    attendees: ['marcus@acme-corp.com'],
    location: 'Zoom',
  },
  {
    id: 'ev-2',
    title: 'Acme client escalation sync',
    start: hoursFromNow(2),
    end: hoursFromNow(2.5),
    attendees: ['marcus@acme-corp.com', 'priya@acme-corp.com', 'client@acme.io'],
    location: 'Conference Room B',
  },
  {
    id: 'ev-3',
    title: 'Deep work: API refactor',
    start: hoursFromNow(3),
    end: hoursFromNow(5),
    attendees: [],
    location: null,
  },
  {
    id: 'ev-4',
    title: 'Team standup',
    start: hoursFromNow(8),
    end: hoursFromNow(8.25),
    attendees: ['team@acme-corp.com'],
    location: 'Zoom',
  },
]

/** Falls back to sample events when the user hasn't connected their Google account in Settings. */
async function demoCalendar(filterCriteria?: Record<string, unknown>): Promise<unknown> {
  await simulateLatency()

  const windowHours = (filterCriteria?.windowHours as number | undefined) ?? 16
  const cutoff = Date.now() + 1000 * 60 * 60 * windowHours
  const events = DEMO_EVENTS.filter((e) => new Date(e.start).getTime() <= cutoff)

  return { source: 'calendar', demoMode: true, windowHours, events }
}

export const calendarConnector: Connector = async (filterCriteria) => {
  if (getValidGoogleAccessToken()) {
    return fetchRealCalendar(filterCriteria)
  }
  return demoCalendar(filterCriteria)
}
