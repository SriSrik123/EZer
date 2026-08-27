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

## Extending with real connectors

Swap a demo connector for a real one by implementing the `Connector` type
in `src/lib/connectors/types.ts` and registering it in
`src/lib/connectors/index.ts` — the runtime, sanitizer, and UI need no
changes. This is the intended Phase 2 integration point for Google OAuth
(Gmail/Calendar), Health Connect/Apple Health, and Slack.
