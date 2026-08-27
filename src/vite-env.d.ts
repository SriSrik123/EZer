/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Google OAuth 2.0 Web Client ID — see README for setup. Optional; Google connect is disabled without it. */
  readonly VITE_GOOGLE_CLIENT_ID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
