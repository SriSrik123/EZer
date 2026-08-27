export interface DispatchedNotification {
  title: string
  body: string
  delivered: 'native' | 'in-app'
}

/**
 * Best-effort native notification with in-app fallback. Never throws —
 * a denied/unsupported Notification API should not fail the pipeline run.
 */
export async function dispatchNotification(
  title: string,
  body: string,
): Promise<DispatchedNotification> {
  if (typeof Notification === 'undefined') {
    return { title, body, delivered: 'in-app' }
  }

  try {
    if (Notification.permission === 'default') {
      await Notification.requestPermission()
    }
    if (Notification.permission === 'granted') {
      new Notification(title, { body })
      return { title, body, delivered: 'native' }
    }
  } catch {
    // fall through to in-app delivery
  }

  return { title, body, delivered: 'in-app' }
}
