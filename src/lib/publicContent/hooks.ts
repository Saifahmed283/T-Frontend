import { useEffect, useState } from "react"

import { api, type PublicContentItem } from "../api"
import type { PublicCollectionState, PublicSettingsState } from "./types"
import { EMPTY, EMPTY_SETTINGS } from "./types"
import { clearPublicContentCache, loadCollection } from "./cache"
import { SETTINGS_CACHE_MS } from "./constants"

/**
 * Hook: usePublicCollection
 *
 * Several homepage sections ask for different collections at the same time, and
 * each one polls. A shared cache plus in-flight de-duplication keeps that to
 * one request per collection per window.
 */
export function usePublicCollection(
  collectionId: string,
  options: {
    pageSize?: number
    pollMs?: number
  } = {},
) {
  const { pageSize = 50, pollMs = 60_000 } = options

  const [state, setState] = useState<PublicCollectionState>(EMPTY as PublicCollectionState)

  useEffect(() => {
    let cancelled = false

    const load = () => {
      loadCollection(collectionId, pageSize).then(
        (result: Awaited<ReturnType<typeof loadCollection>>) => {
          if (cancelled) return
          setState({
            items: result.items,
            total: result.total,
            live: true,
            loading: false,
          })
        },
        () => {
          if (cancelled) return
          // Keep the static fallback: mark the feed as not live rather than
          // alarming a reader when the marketing API is briefly unreachable.
          setState({ items: [], total: 0, live: false, loading: false })
        },
      )
    }

    load()

    const timer = pollMs > 0 ? window.setInterval(load, pollMs) : undefined

    return () => {
      cancelled = true
      if (timer !== undefined) window.clearInterval(timer)
    }
  }, [collectionId, pageSize, pollMs])

  return state
}

/**
 * Hook: usePublicItem
 *
 * Loads a single public content item by slug. Falls back to null when the API
 * is unreachable.
 */
export function usePublicItem(
  collectionId: string,
  slug: string | undefined,
  options: { pollMs?: number } = {},
) {
  const { pollMs = 0 } = options

  const [item, setItem] = useState<PublicContentItem | null>(null)
  const [loading, setLoading] = useState(Boolean(slug))

  useEffect(() => {
    if (!slug) {
      setItem(null)
      setLoading(false)
      return
    }

    let cancelled = false

    const load = () => {
      api
        .publicContentGet(collectionId, slug)
        .then((result: PublicContentItem) => {
          if (!cancelled) {
            setItem(result)
            setLoading(false)
          }
        })
        .catch(() => {
          if (!cancelled) setLoading(false)
        })
    }

    setLoading(true)
    load()

    const timer = pollMs > 0 ? window.setInterval(load, pollMs) : undefined

    return () => {
      cancelled = true
      if (timer !== undefined) window.clearInterval(timer)
    }
  }, [collectionId, slug, pollMs])

  return { item, loading }
}

/**
 * Hook: usePublicSettings
 *
 * Public site settings (contact, legal, social, SEO, hero, announcement,
 * navigation). Loaded once and polled at the public cache TTL so a published
 * edit reaches readers without a redeploy. Falls back to static defaults when
 * the API is unreachable.
 */
let settingsCache: { at: number; value: PublicSettingsState } | null = null

export function usePublicSettings() {
  const [state, setState] = useState<PublicSettingsState>(EMPTY_SETTINGS)

  useEffect(() => {
    let cancelled = false

    const load = () => {
      if (
        settingsCache &&
        Date.now() - settingsCache.at < SETTINGS_CACHE_MS
      ) {
        if (!cancelled) setState(settingsCache.value)
        return
      }

      api
        .publicSettings()
        .then((result: Record<string, unknown>) => {
          if (cancelled) return
          const next: PublicSettingsState = {
            settings: result,
            updatedAt: null,
            live: true,
            loading: false,
          }
          settingsCache = { at: Date.now(), value: next }
          if (!cancelled) setState(next)
        })
        .catch(() => {
          if (!cancelled) setState({ ...EMPTY_SETTINGS, loading: false })
        })
    }

    load()

    const timer = window.setInterval(load, SETTINGS_CACHE_MS)

    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [])

  return state
}

export { clearPublicContentCache }