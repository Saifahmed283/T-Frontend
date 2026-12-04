import { api } from "../api"
import { COLLECTION_CACHE_MS } from "./constants"

type CollectionResult = Awaited<ReturnType<typeof api.publicContentList>>

/**
 * Collection-level cache with in-flight de-duplication.
 *
 * Several homepage sections ask for different collections at the same time, and
 * each one polls. A tiny shared cache plus in-flight de-duplication keeps that
 * to one request per collection per window, which matters against the public
 * API's per-IP rate limit. The TTL is deliberately short (10s) so the 60s poll
 * still delivers an editor's change promptly.
 */
const collectionCache = new Map<string, { at: number; value: CollectionResult }>()
const collectionInflight = new Map<string, Promise<CollectionResult>>()

// Tests need a clean module-level cache; this is also useful if a future caller
// wants to force the next read to bypass a stale entry.
export function clearPublicContentCache() {
  collectionCache.clear()
  collectionInflight.clear()
}

export function loadCollection(collectionId: string, pageSize: number) {
  const key = `${collectionId}:${pageSize}`

  const cached = collectionCache.get(key)
  if (cached && Date.now() - cached.at < COLLECTION_CACHE_MS) {
    return Promise.resolve(cached.value)
  }

  const pending = collectionInflight.get(key)
  if (pending) return pending

  const request = api.publicContentList(collectionId, { pageSize }).then(
    (value: CollectionResult) => {
      collectionCache.set(key, { at: Date.now(), value })
      collectionInflight.delete(key)
      return value
    },
    (error: unknown) => {
      collectionInflight.delete(key)
      throw error
    },
  )

  collectionInflight.set(key, request)
  return request
}