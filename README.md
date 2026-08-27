# EZer — Intelligent Personal Automation

Zero-setup, consumer-grade AI shortcuts. No API keys, no YAML/JSON config,
no server to run — just tap a tile or describe what you want automated in
plain English.

This is the Phase 1 MVP described in the [System Architecture & Technical
Specification](#) doc: a client-only React/Vite PWA that compiles natural
language into structured, typed automation pipelines and executes them
entirely in the browser.

## How it works

- **Skills** are typed pipelines (`src/types/skill.ts`) of `fetch_data` →
  `llm_process` → `dispatch_notification` steps, validated with Zod
  (`src/lib/validation.ts`) before they're ever run.
- **Puter.js** (`src/lib/puter.ts`, loaded via script tag in `index.html`)
  is the zero-cost inference broker — no API keys, no backend billing. It
  both compiles chat prompts into skill JSON and runs the synthesis steps
  inside each pipeline.
- **Connectors** (`src/lib/connectors/`) are the deterministic data-fetch
  layer. This build ships demo-mode connectors that generate realistic
  sample Gmail/Calendar/fitness/weather data so every preset skill runs
  end-to-end without an OAuth backend; each implements the same
  `Connector` signature a real Google/Health Connect integration would use
  in Phase 2, so swapping one in later doesn't touch the runtime.
- **Runtime** (`src/lib/runtime.ts`) executes a skill's pipeline in order,
  threading each step's output forward by `outputKey`, sanitizing data
  (`src/lib/sanitize.ts`) before it reaches an LLM prompt, and gating any
  external-facing action behind explicit confirmation.
- **Persistence** is IndexedDB (`src/lib/db.ts`, via `idb`) — skills and
  run history live entirely on-device.
- **AI Skill Builder** (`src/components/SkillBuilderChat.tsx`) is the
  conversational compiler: describe an automation, the LLM asks
  clarifying questions if needed, then emits a validated skill you can
  save straight to your library.

## Preset skills

Five ready-to-run skills ship out of the box: Executive Morning Brief, VIP
Email Watchdog, Meeting Prep Card, Daily Focus & Recovery, and
End-of-Day Wrapup (`src/lib/presetSkills.ts`).

## Getting started

```bash
npm install
npm run dev
```

Puter.js requires outbound network access to `js.puter.com` — if it can't
load, AI-processing steps fail gracefully with a clear in-app error rather
than hanging or crashing.

```bash
npm run build   # typecheck + production build
npm run lint    # oxlint
```

## Connecting your Google account (Gmail + Calendar)

Skills fall back to demo data until you connect a real Google account from
**Settings** (the gear icon in the header). The connection uses Google's
own client-side OAuth flow (Google Identity Services) — no backend, no
client secret stored anywhere, just an access token kept in your browser's
`localStorage` for the session. You'll need a Google OAuth Client ID
before the "Connect Google" button will do anything.

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
   and create a project (or pick an existing one).
2. **APIs & Services → Library**: enable the **Gmail API** and the
   **Google Calendar API**.
3. **APIs & Services → OAuth consent screen**: choose "External", fill in
   an app name and your support email, and add these scopes:
   - `.../auth/gmail.readonly`
   - `.../auth/calendar.readonly`
   - `.../auth/userinfo.email`

   While the app is in "Testing" mode (the default, and fine for personal
   use), add your own Google account under **Test users** — otherwise
   Google will refuse to grant it a token.
4. **APIs & Services → Credentials → Create Credentials → OAuth client
   ID**: application type **Web application**. Under **Authorized
   JavaScript origins**, add the exact origin(s) you'll run the app from,
   e.g. `http://localhost:5173` for local dev (no path, no trailing
   slash). You don't need a redirect URI for this flow.
5. Copy the generated Client ID (it looks like
   `123456789-abc...apps.googleusercontent.com`).
6. In the project root, copy `.env.example` to `.env` and paste it in:
   ```
   VITE_GOOGLE_CLIENT_ID=123456789-abc...apps.googleusercontent.com
   ```
   `.env` is gitignored — never commit your Client ID's project alongside
   real user data, and never commit a client *secret* (this flow doesn't
   use one, so you shouldn't have one).
7. Restart `npm run dev` so Vite picks up the new env var, open
   **Settings**, and click **Connect Google**. The first time, Google
   will show an "unverified app" warning (normal for a personal OAuth
   client that hasn't gone through Google's verification review) — click
   **Advanced → Go to (your app name)** to proceed.

Once connected, the Executive Morning Brief, Meeting Prep Card, and every
other skill that reads Gmail/Calendar will use your real inbox and
calendar automatically — the demo connector is only ever a fallback for
when you're not connected. The access token expires after about an hour
(no refresh token in this flow); reconnect from Settings when it does.

## Live weather (no account needed)

The **Live Weather** toggle in Settings switches the weather connector
from demo data to [Open-Meteo](https://open-meteo.com/) — a free API that
needs no key — using your browser's geolocation permission. If location
access is denied or unavailable, it falls back to demo data instead of
failing the whole skill run.

## What's not connected yet, and why

- **Fitness (Apple Health / Health Connect)**: health data isn't exposed
  through any web API — it requires the native mobile app (Capacitor),
  which is Phase 2/3 of the roadmap. Demo data only, for now.
- **Slack**: Slack's OAuth requires exchanging a client *secret* for a
  token server-side; a client-only app can't do that securely. Real Slack
  support needs a small backend (or a serverless function) to hold that
  secret — out of scope for this build. Demo data only, for now.

## Extending with real connectors

Swap a demo connector for a real one by implementing the `Connector` type
in `src/lib/connectors/types.ts` and registering it in
`src/lib/connectors/index.ts` — the runtime, sanitizer, and UI need no
changes. `src/lib/connectors/gmail.ts` and `calendar.ts` show the pattern
already in use: try the real API when a valid token exists
(`src/lib/googleAuth.ts`), otherwise fall back to demo data.
