import { useEffect, useState, type ReactNode } from 'react'
import { ArrowLeft, BatteryCharging, Calendar, Cloud, Loader2, Mail, MessageSquare } from 'lucide-react'
import {
  connectGoogle,
  disconnectGoogle,
  getGoogleConnectionStatus,
  isGoogleConfigured,
  type GoogleConnectionStatus,
} from '../lib/googleAuth'
import { isLiveWeatherEnabled, setLiveWeatherEnabled } from '../lib/localSettings'

interface SettingsPageProps {
  onClose: () => void
}

function formatExpiry(expiresAt?: number): string {
  if (!expiresAt) return ''
  const minutes = Math.max(0, Math.round((expiresAt - Date.now()) / 60000))
  return minutes <= 1 ? 'expires in under a minute' : `expires in ~${minutes} min`
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
        checked ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700'
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0.5'
        }`}
      />
    </button>
  )
}

function SettingsCard({
  icon,
  iconColor,
  title,
  children,
}: {
  icon: ReactNode
  iconColor: string
  title: string
  children: ReactNode
}) {
  return (
    <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
      <div className="flex items-center gap-3">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
          style={{ backgroundColor: `${iconColor}1a`, color: iconColor }}
        >
          {icon}
        </div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      </div>
      <div className="mt-3">{children}</div>
    </div>
  )
}

export function SettingsPage({ onClose }: SettingsPageProps) {
  const [googleStatus, setGoogleStatus] = useState<GoogleConnectionStatus>(() =>
    getGoogleConnectionStatus(),
  )
  const [connecting, setConnecting] = useState(false)
  const [googleError, setGoogleError] = useState<string | null>(null)
  const [liveWeather, setLiveWeather] = useState(isLiveWeatherEnabled())

  const configured = isGoogleConfigured()

  useEffect(() => {
    setLiveWeatherEnabled(liveWeather)
  }, [liveWeather])

  async function handleConnect() {
    setConnecting(true)
    setGoogleError(null)
    try {
      const status = await connectGoogle()
      setGoogleStatus(status)
    } catch (err) {
      setGoogleError(err instanceof Error ? err.message : String(err))
    } finally {
      setConnecting(false)
    }
  }

  function handleDisconnect() {
    disconnectGoogle()
    setGoogleStatus({ connected: false })
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <div className="mb-6 flex items-center gap-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-semibold">Settings</h1>
      </div>

      <div className="space-y-4">
        <SettingsCard icon={<Mail className="h-5 w-5" />} iconColor="#ef4444" title="Google (Gmail + Calendar)">
          {!configured ? (
            <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
              Not configured yet. Add <code className="rounded bg-black/10 px-1">VITE_GOOGLE_CLIENT_ID</code> to a{' '}
              <code className="rounded bg-black/10 px-1">.env</code> file and restart the dev server — see the
              README for step-by-step setup.
            </div>
          ) : googleStatus.connected ? (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm text-slate-700 dark:text-slate-200">
                  Connected{googleStatus.email ? ` as ${googleStatus.email}` : ''}
                </p>
                <p className="text-xs text-slate-400">{formatExpiry(googleStatus.expiresAt)}</p>
              </div>
              <button
                type="button"
                onClick={handleDisconnect}
                className="shrink-0 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <div>
              <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
                Grants read-only access to your inbox and calendar so skills can use your real data instead
                of demo data.
              </p>
              <button
                type="button"
                onClick={handleConnect}
                disabled={connecting}
                className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
              >
                {connecting && <Loader2 className="h-4 w-4 animate-spin" />}
                Connect Google
              </button>
              {googleError && <p className="mt-2 text-xs text-red-500">{googleError}</p>}
            </div>
          )}
        </SettingsCard>

        <SettingsCard icon={<Calendar className="h-5 w-5" />} iconColor="#3b82f6" title="Calendar">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Uses the same Google connection above — no separate setup needed.
          </p>
        </SettingsCard>

        <SettingsCard icon={<Cloud className="h-5 w-5" />} iconColor="#0ea5e9" title="Live Weather">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Use your browser's location for real-time weather (Open-Meteo). No account needed.
            </p>
            <Toggle checked={liveWeather} onChange={setLiveWeather} />
          </div>
        </SettingsCard>

        <SettingsCard
          icon={<BatteryCharging className="h-5 w-5" />}
          iconColor="#10b981"
          title="Fitness (Apple Health / Health Connect)"
        >
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Health data isn't accessible from a browser — this needs the native mobile app (Phase 2).
            Using demo data for now.
          </p>
        </SettingsCard>

        <SettingsCard icon={<MessageSquare className="h-5 w-5" />} iconColor="#8b5cf6" title="Slack">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Slack's OAuth requires a backend to securely exchange the app secret, which this client-only
            build doesn't have. Using demo data for now.
          </p>
        </SettingsCard>
      </div>
    </div>
  )
}
