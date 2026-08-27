const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client'
const STORAGE_KEY = 'ezer.google.auth'

const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/userinfo.email',
].join(' ')

interface StoredGoogleAuth {
  accessToken: string
  expiresAt: number
  email?: string
}

interface GisTokenResponse {
  access_token: string
  expires_in: number
  error?: string
  error_description?: string
}

interface GisTokenClient {
  requestAccessToken: (overrides?: { prompt?: string }) => void
}

interface GoogleAccountsGlobal {
  accounts: {
    oauth2: {
      initTokenClient: (config: {
        client_id: string
        scope: string
        callback: (resp: GisTokenResponse) => void
      }) => GisTokenClient
      revoke: (token: string, callback: () => void) => void
    }
  }
}

declare global {
  interface Window {
    google?: GoogleAccountsGlobal
  }
}

export class GoogleAuthError extends Error {}

let gisLoadPromise: Promise<void> | null = null

/** Loads Google Identity Services on first use — never blocks initial page render. */
function loadGisScript(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve()
  if (gisLoadPromise) return gisLoadPromise

  gisLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GIS_SCRIPT_URL
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => reject(new GoogleAuthError('Failed to load Google Identity Services.'))
    document.head.appendChild(script)
  })
  return gisLoadPromise
}

export function getGoogleClientId(): string | undefined {
  return import.meta.env.VITE_GOOGLE_CLIENT_ID
}

export function isGoogleConfigured(): boolean {
  return Boolean(getGoogleClientId())
}

function readStoredAuth(): StoredGoogleAuth | null {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as StoredGoogleAuth
  } catch {
    return null
  }
}

function writeStoredAuth(auth: StoredGoogleAuth | null): void {
  if (auth) localStorage.setItem(STORAGE_KEY, JSON.stringify(auth))
  else localStorage.removeItem(STORAGE_KEY)
}

export interface GoogleConnectionStatus {
  connected: boolean
  email?: string
  expiresAt?: number
}

export function getGoogleConnectionStatus(): GoogleConnectionStatus {
  const auth = readStoredAuth()
  if (!auth || auth.expiresAt < Date.now()) return { connected: false }
  return { connected: true, email: auth.email, expiresAt: auth.expiresAt }
}

/**
 * Returns a currently-valid access token, or null if not connected or expired.
 * The implicit grant used here has no refresh token, so an expired token
 * means the user needs to reconnect from Settings — there's no silent renewal.
 */
export function getValidGoogleAccessToken(): string | null {
  const auth = readStoredAuth()
  if (!auth || auth.expiresAt < Date.now()) return null
  return auth.accessToken
}

async function fetchGoogleEmail(accessToken: string): Promise<string | undefined> {
  try {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (!res.ok) return undefined
    const data = (await res.json()) as { email?: string }
    return data.email
  } catch {
    return undefined
  }
}

/**
 * Runs the Google OAuth implicit grant entirely in the browser (Google
 * Identity Services token client) — no client secret, no backend. Must be
 * called from a user gesture (e.g. a button click) or the popup will be
 * blocked.
 */
export async function connectGoogle(): Promise<GoogleConnectionStatus> {
  const clientId = getGoogleClientId()
  if (!clientId) {
    throw new GoogleAuthError(
      'No Google Client ID configured. Add VITE_GOOGLE_CLIENT_ID to .env and restart the dev server — see README.',
    )
  }

  await loadGisScript()
  if (!window.google?.accounts?.oauth2) {
    throw new GoogleAuthError('Google Identity Services failed to initialize.')
  }

  const response = await new Promise<GisTokenResponse>((resolve, reject) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: GOOGLE_SCOPES,
      callback: (resp) => {
        if (resp.error) {
          reject(new GoogleAuthError(resp.error_description ?? resp.error))
        } else {
          resolve(resp)
        }
      },
    })
    client.requestAccessToken()
  })

  const expiresAt = Date.now() + response.expires_in * 1000
  const email = await fetchGoogleEmail(response.access_token)
  writeStoredAuth({ accessToken: response.access_token, expiresAt, email })
  return { connected: true, email, expiresAt }
}

export function disconnectGoogle(): void {
  const auth = readStoredAuth()
  if (auth?.accessToken && window.google?.accounts?.oauth2) {
    window.google.accounts.oauth2.revoke(auth.accessToken, () => {})
  }
  writeStoredAuth(null)
}
