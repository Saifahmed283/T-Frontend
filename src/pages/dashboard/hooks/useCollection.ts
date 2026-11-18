import { useCallback, useEffect, useRef, useState } from "react"

import { useDebouncedValue } from "@/hooks/useDebouncedValue"
import { api, type ContentItem, type ContentStatus } from "@/lib/api"

const SEARCH_DEBOUNCE_MS = 300

export function useCollection(
  collectionId: string,
  refreshKey?: number,
) {
  const [items, setItems] = useState<ContentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<ContentStatus | undefined>(undefined)
  const [search, setSearch] = useState("")
  const [geography, setGeography] = useState("")
  const [sector, setSector] = useState("")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  // The input renders `search` immediately; the network only sees the settled
  // value, so typing does not fire one request per keystroke.
  const debouncedSearch = useDebouncedValue(search, SEARCH_DEBOUNCE_MS)
  const debouncedGeography = useDebouncedValue(geography, SEARCH_DEBOUNCE_MS)
  const debouncedSector = useDebouncedValue(sector, SEARCH_DEBOUNCE_MS)

  // Ignore a slow earlier response if a newer one has already been requested.
  const requestId = useRef(0)

  const load = useCallback(async () => {
    const id = ++requestId.current
    setLoading(true)
    setError(null)
    try {
      const res = await api.contentList(collectionId, {
        status,
        search: debouncedSearch,
        geography: debouncedGeography,
        sector: debouncedSector,
        page,
        pageSize: 20,
      })
      if (id !== requestId.current) return
      setItems(res.items)
      setTotalPages(res.pagination.totalPages)
    } catch {
      if (id !== requestId.current) return
      /* Store a stable key; the page translates it so switching language
         never leaves a stale English error on screen. Rows already on screen
         stay put: a failed background refresh must not blank the list. */
      setError("collection.loadFailed")
    } finally {
      if (id === requestId.current) setLoading(false)
    }
  }, [collectionId, status, debouncedSearch, debouncedGeography, debouncedSector, page, refreshKey])

  useEffect(() => {
    void load()
  }, [load])

  const updateSearch = useCallback((value: string) => {
    setSearch(value)
    setPage(1)
  }, [])

  const updateGeography = useCallback((value: string) => {
    setGeography(value)
    setPage(1)
  }, [])

  const updateSector = useCallback((value: string) => {
    setSector(value)
    setPage(1)
  }, [])

  const updateStatus = useCallback((value: ContentStatus | undefined) => {
    setStatus(value)
    setPage(1)
  }, [])

  return {
    items,
    loading,
    error,
    status,
    setStatus: updateStatus,
    search,
    setSearch: updateSearch,
    geography,
    setGeography: updateGeography,
    sector,
    setSector: updateSector,
    page,
    setPage,
    totalPages,
    reload: load,
    setItems,
  }
}
