const MAX_TOKENS_PER_SOURCE = 1000
// Rough heuristic (~4 chars/token) — good enough for a client-side pre-flight cap.
const MAX_CHARS_PER_SOURCE = MAX_TOKENS_PER_SOURCE * 4

const TRACKING_PIXEL_RE = /<img[^>]+width=["']?1["']?[^>]*>/gi
const EMAIL_SIGNATURE_RE = /^--\s*\n[\s\S]*$/m
const AUTH_HASH_RE = /\b[A-Za-z0-9+/]{40,}={0,2}\b/g

/** Strips tracking pixels, signature blocks, and raw auth-looking hashes before LLM dispatch. */
function stripPII(value: string): string {
  return value
    .replace(TRACKING_PIXEL_RE, '')
    .replace(EMAIL_SIGNATURE_RE, '')
    .replace(AUTH_HASH_RE, '[redacted]')
}

function truncate(value: string): string {
  return value.length > MAX_CHARS_PER_SOURCE
    ? `${value.slice(0, MAX_CHARS_PER_SOURCE)}… [truncated]`
    : value
}

/** Sanitizes a single fetch_data step's output before it reaches an LLM prompt. */
export function sanitizeForContext(data: unknown): unknown {
  if (typeof data === 'string') return truncate(stripPII(data))
  if (Array.isArray(data)) return data.map(sanitizeForContext)
  if (data && typeof data === 'object') {
    return Object.fromEntries(
      Object.entries(data as Record<string, unknown>).map(([k, v]) => [k, sanitizeForContext(v)]),
    )
  }
  return data
}
