import { getValidGoogleAccessToken } from '../googleAuth'

interface CalendarEventResponse {
  id: string
  summary?: string
  start?: { dateTime?: string; date?: string }
  end?: { dateTime?: string; date?: string }
  attendees?: { email: string }[]
  location?: string
}

interface CalendarListResponse {
  items?: CalendarEventResponse[]
}

/** Real Google Calendar API connector — used automatically once the user connects their Google account in Settings. */
export async function fetchRealCalendar(filterCriteria?: Record<string, unknown>): Promise<unknown> {
  const accessToken = getValidGoogleAccessToken()
  if (!accessToken) throw new Error('Google account not connected')

  const windowHours = (filterCriteria?.windowHours as number | undefined) ?? 16
  const url = new URL('https://www.googleapis.com/calendar/v3/calendars/primary/events')
  url.searchParams.set('timeMin', new Date().toISOString())
  url.searchParams.set('timeMax', new Date(Date.now() + windowHours * 60 * 60 * 1000).toISOString())
  url.searchParams.set('singleEvents', 'true')
  url.searchParams.set('orderBy', 'startTime')
  url.searchParams.set('maxResults', '20')

  const res = await fetch(url.toString(), { headers: { Authorization: `Bearer ${accessToken}` } })
  if (!res.ok) {
    throw new Error(`Calendar API error ${res.status}: ${await res.text()}`)
  }
  const data = (await res.json()) as CalendarListResponse

  return {
    source: 'calendar',
    demoMode: false,
    windowHours,
    events: (data.items ?? []).map((e) => ({
      id: e.id,
      title: e.summary ?? '(no title)',
      start: e.start?.dateTime ?? e.start?.date,
      end: e.end?.dateTime ?? e.end?.date,
      attendees: e.attendees?.map((a) => a.email) ?? [],
      location: e.location ?? null,
    })),
  }
}
