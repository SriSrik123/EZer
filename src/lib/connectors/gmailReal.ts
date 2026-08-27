import { getValidGoogleAccessToken } from '../googleAuth'

interface GmailListResponse {
  messages?: { id: string }[]
}

interface GmailMessageResponse {
  id: string
  snippet: string
  internalDate: string
  payload?: { headers?: { name: string; value: string }[] }
}

function header(message: GmailMessageResponse, name: string): string {
  return message.payload?.headers?.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? ''
}

async function gmailFetch<T>(accessToken: string, path: string): Promise<T> {
  const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/${path}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) {
    throw new Error(`Gmail API error ${res.status}: ${await res.text()}`)
  }
  return res.json() as Promise<T>
}

function buildQuery(filterCriteria?: Record<string, unknown>): string {
  const onlyImportant = filterCriteria?.onlyImportant as boolean | undefined
  const onlyUnread = filterCriteria?.onlyUnread as boolean | undefined
  const sender = filterCriteria?.sender as string | undefined
  const keywords = filterCriteria?.keywords as string[] | undefined

  const parts: string[] = []
  if (onlyImportant) parts.push('is:important')
  if (onlyUnread) parts.push('is:unread')
  if (sender) parts.push(`from:${sender}`)
  if (keywords?.length) parts.push(`(${keywords.map((k) => `"${k}"`).join(' OR ')})`)

  return parts.length ? parts.join(' ') : 'is:unread'
}

/** Real Gmail API connector — used automatically once the user connects their Google account in Settings. */
export async function fetchRealGmail(filterCriteria?: Record<string, unknown>): Promise<unknown> {
  const accessToken = getValidGoogleAccessToken()
  if (!accessToken) throw new Error('Google account not connected')

  const query = buildQuery(filterCriteria)
  const list = await gmailFetch<GmailListResponse>(
    accessToken,
    `messages?maxResults=10&q=${encodeURIComponent(query)}`,
  )

  const messages = await Promise.all(
    (list.messages ?? []).map((m) =>
      gmailFetch<GmailMessageResponse>(
        accessToken,
        `messages/${m.id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject`,
      ),
    ),
  )

  return {
    source: 'gmail',
    demoMode: false,
    emails: messages.map((m) => ({
      id: m.id,
      from: header(m, 'From'),
      subject: header(m, 'Subject'),
      snippet: m.snippet,
      receivedAt: new Date(Number(m.internalDate)).toISOString(),
      isImportant: true,
      isUnread: true,
    })),
  }
}
