/**
 * Cache TTLs for public content hooks.
 *
 * The public endpoints cache for 60 seconds, so the default poll matches that
 * window — an editor's published change appears without a redeploy.
 * Collection-level TTL is shorter (10s) so the 60s poll still delivers an
 * editor's change promptly.
 */
export const COLLECTION_CACHE_MS = 10_000
export const SETTINGS_CACHE_MS = 60_000