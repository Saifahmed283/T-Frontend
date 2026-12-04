/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL for the Terramorph API. Empty string means same-origin (dev proxy). */
  readonly VITE_API_URL?: string
  /** Public Cloudflare Turnstile site key (the matching secret stays backend-only). */
  readonly VITE_TURNSTILE_SITEKEY: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
