import type { Connector } from './types'
import { simulateLatency } from './types'
import { getValidGoogleAccessToken } from '../googleAuth'
import { fetchRealGmail } from './gmailReal'

interface DemoEmail {
  id: string
  from: string
  subject: string
  snippet: string
  receivedAt: string
  isImportant: boolean
  isUnread: boolean
}

const DEMO_INBOX: DemoEmail[] = [
  {
    id: 'em-1',
    from: 'Priya Nair <priya@acme-corp.com>',
    subject: 'Re: Q3 deliverable timeline',
    snippet:
      'Can we pull the launch date in by a week? Need your read on whether the API work supports that.',
    receivedAt: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
    isImportant: true,
    isUnread: true,
  },
  {
    id: 'em-2',
    from: 'Linear <notifications@linear.app>',
    subject: '3 issues assigned to you were updated',
    snippet: 'ENG-482 moved to In Review, ENG-491 moved to Done...',
    receivedAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
    isImportant: false,
    isUnread: true,
  },
  {
    id: 'em-3',
    from: 'Marcus (Manager) <marcus@acme-corp.com>',
    subject: 'Urgent: client escalation on Acme deployment',
    snippet:
      'Client flagged a regression in prod this morning, need a status update before the 2pm call.',
    receivedAt: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
    isImportant: true,
    isUnread: true,
  },
  {
    id: 'em-4',
    from: 'GitHub <noreply@github.com>',
    subject: '[ezer] New pull request review requested',
    snippet: 'srisrik123 requested your review on #42',
    receivedAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    isImportant: false,
    isUnread: false,
  },
]

/**
 * Falls back to realistic sample inbox data when the user hasn't connected
 * their Google account in Settings, so the pipeline and LLM synthesis steps
 * can still be exercised end-to-end without any setup.
 */
async function demoGmail(filterCriteria?: Record<string, unknown>): Promise<unknown> {
  await simulateLatency()

  let results = DEMO_INBOX
  const sender = filterCriteria?.sender as string | undefined
  const keywords = filterCriteria?.keywords as string[] | undefined
  const onlyImportant = filterCriteria?.onlyImportant as boolean | undefined
  const onlyUnread = filterCriteria?.onlyUnread as boolean | undefined

  if (sender) {
    results = results.filter((e) => e.from.toLowerCase().includes(sender.toLowerCase()))
  }
  if (keywords?.length) {
    results = results.filter((e) =>
      keywords.some(
        (kw) =>
          e.subject.toLowerCase().includes(kw.toLowerCase()) ||
          e.snippet.toLowerCase().includes(kw.toLowerCase()),
      ),
    )
  }
  if (onlyImportant) results = results.filter((e) => e.isImportant)
  if (onlyUnread) results = results.filter((e) => e.isUnread)

  return { source: 'gmail', demoMode: true, emails: results }
}

export const gmailConnector: Connector = async (filterCriteria) => {
  if (getValidGoogleAccessToken()) {
    return fetchRealGmail(filterCriteria)
  }
  return demoGmail(filterCriteria)
}
