import type { UserSkill } from '../types/skill'

const now = () => new Date().toISOString()

export const presetSkills: UserSkill[] = [
  {
    id: 'skill-01',
    title: 'Executive Morning Brief',
    description:
      'Aggregates your calendar, urgent unread emails, weather, and recovery stats into a 3-bullet executive summary.',
    icon: 'Sunrise',
    colorScheme: '#f59e0b',
    trigger: { type: 'manual' },
    pipeline: [
      { stepId: 'get-calendar', actionType: 'fetch_data', provider: 'calendar', outputKey: 'calendarData' },
      {
        stepId: 'get-emails',
        actionType: 'fetch_data',
        provider: 'gmail',
        outputKey: 'emailData',
      },
      { stepId: 'get-weather', actionType: 'fetch_data', provider: 'weather', outputKey: 'weatherData' },
      { stepId: 'get-fitness', actionType: 'fetch_data', provider: 'fitness', outputKey: 'fitnessData' },
      {
        stepId: 'synthesize-brief',
        actionType: 'llm_process',
        modelTarget: 'gemini-2.5-flash',
        promptTemplate:
          'Using today\'s calendar, unread important emails, weather, and recovery stats, write a 3-bullet executive morning brief. Lead with the single highest-priority item.',
        outputKey: 'brief',
      },
      {
        stepId: 'notify',
        actionType: 'dispatch_notification',
        promptTemplate: '{{brief}}',
        outputKey: 'notification',
      },
    ],
    createdAt: now(),
    isEnabled: true,
    isPreset: true,
  },
  {
    id: 'skill-02',
    title: 'VIP Email Watchdog',
    description:
      'Polls your inbox for messages from key senders or marked urgent, extracts the core ask, and drafts a reply.',
    icon: 'MailWarning',
    colorScheme: '#ef4444',
    trigger: {
      type: 'interval',
      intervalMinutes: 30,
      eventSource: 'gmail',
      filterCriteria: { onlyImportant: true, onlyUnread: true },
    },
    pipeline: [
      {
        stepId: 'poll-inbox',
        actionType: 'fetch_data',
        provider: 'gmail',
        outputKey: 'vipEmails',
      },
      {
        stepId: 'extract-and-draft',
        actionType: 'llm_process',
        modelTarget: 'claude-3-7-sonnet',
        promptTemplate:
          'For each important unread email, extract the core ask in one line, then draft a short, professional reply. Skip anything that is not actually urgent.',
        outputKey: 'draftSummary',
      },
      {
        stepId: 'confirm-send',
        actionType: 'user_confirmation',
        outputKey: 'sendApproval',
      },
      {
        stepId: 'notify',
        actionType: 'dispatch_notification',
        promptTemplate: '{{draftSummary}}',
        outputKey: 'notification',
      },
    ],
    createdAt: now(),
    isEnabled: true,
    isPreset: true,
  },
  {
    id: 'skill-03',
    title: 'Meeting Prep Card',
    description:
      'Detects your next meeting, pulls relevant email threads with attendees, and generates context notes.',
    icon: 'CalendarClock',
    colorScheme: '#3b82f6',
    trigger: { type: 'event', eventSource: 'calendar', filterCriteria: { windowHours: 1 } },
    pipeline: [
      {
        stepId: 'get-next-meeting',
        actionType: 'fetch_data',
        provider: 'calendar',
        outputKey: 'upcomingMeetings',
      },
      {
        stepId: 'get-attendee-threads',
        actionType: 'fetch_data',
        provider: 'gmail',
        outputKey: 'relatedEmails',
      },
      {
        stepId: 'build-context-notes',
        actionType: 'llm_process',
        modelTarget: 'claude-3-7-sonnet',
        promptTemplate:
          'Using the next meeting and related email threads with its attendees, write a short prep card: who is attending, open threads, and one suggested talking point.',
        outputKey: 'prepCard',
      },
      {
        stepId: 'notify',
        actionType: 'dispatch_notification',
        promptTemplate: '{{prepCard}}',
        outputKey: 'notification',
      },
    ],
    createdAt: now(),
    isEnabled: true,
    isPreset: true,
  },
  {
    id: 'skill-04',
    title: 'Daily Focus & Recovery',
    description:
      'Correlates your sleep score with scheduled deep-work blocks and suggests schedule adjustments.',
    icon: 'BatteryCharging',
    colorScheme: '#10b981',
    trigger: { type: 'manual' },
    pipeline: [
      { stepId: 'get-recovery', actionType: 'fetch_data', provider: 'fitness', outputKey: 'recovery' },
      { stepId: 'get-schedule', actionType: 'fetch_data', provider: 'calendar', outputKey: 'schedule' },
      {
        stepId: 'correlate',
        actionType: 'llm_process',
        modelTarget: 'gemini-2.5-flash',
        promptTemplate:
          'Compare recovery/sleep data against today\'s deep-work blocks. If recovery is low, suggest moving demanding work to a lighter slot or shortening it. Be specific and brief.',
        outputKey: 'recommendation',
      },
      {
        stepId: 'notify',
        actionType: 'dispatch_notification',
        promptTemplate: '{{recommendation}}',
        outputKey: 'notification',
      },
    ],
    createdAt: now(),
    isEnabled: true,
    isPreset: true,
  },
  {
    id: 'skill-05',
    title: 'End-of-Day Wrapup',
    description:
      'Generates a daily accomplishment log from sent emails and completed events, and queues carryovers for tomorrow.',
    icon: 'Moon',
    colorScheme: '#8b5cf6',
    trigger: { type: 'manual' },
    pipeline: [
      { stepId: 'get-sent', actionType: 'fetch_data', provider: 'gmail', outputKey: 'sentToday' },
      { stepId: 'get-events', actionType: 'fetch_data', provider: 'calendar', outputKey: 'eventsToday' },
      {
        stepId: 'summarize-day',
        actionType: 'llm_process',
        modelTarget: 'gemini-2.5-flash',
        promptTemplate:
          'Summarize what got done today as a short accomplishment log, then list up to 3 items that should carry over to tomorrow morning.',
        outputKey: 'wrapup',
      },
      {
        stepId: 'notify',
        actionType: 'dispatch_notification',
        promptTemplate: '{{wrapup}}',
        outputKey: 'notification',
      },
    ],
    createdAt: now(),
    isEnabled: true,
    isPreset: true,
  },
]
