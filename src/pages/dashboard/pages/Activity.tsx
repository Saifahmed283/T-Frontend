import { useCallback, useEffect, useState } from "react"
import { Clock3, ChevronDown } from "lucide-react"

import { api, type ActivityFeed, type ActivityItem } from "@/lib/api"
import { useRealtimeEvent } from "@/lib/realtime"
import { useToastActions } from "../ui"
import { Button, Heading } from "../ui"
import { Empty, timeAgo } from "../shared"
import { useDashboardLang } from "../i18n"

const PAGE_SIZE = 20

export function ActivityPage() {
  const [items, setItems] = useState<ActivityItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(false)

  const { error: toastError } = useToastActions()
  const { t, lang, errorMessage } = useDashboardLang()

  const load = useCallback(
    async (before?: string) => {
      try {
        const res = await api.activity({ limit: PAGE_SIZE, before })
        if (before) {
          setItems((prev) => [...prev, ...res.items])
        } else {
          setItems(res.items)
        }
        setNextCursor(res.nextCursor ?? null)
        setHasMore(!!res.nextCursor)
      } catch (e) {
        if (before) {
          toastError(t("activity.moreError"))
        } else {
          toastError(errorMessage(e))
        }
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    /* toastError is intentionally omitted: useToastActions recreates it on
       every render, and including it would refetch the feed in a loop. The
       underlying addToast is stable, so the captured callback is safe. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, errorMessage],
  )

  useEffect(() => {
    load()
  }, [load])

  // Fresh events reset the whole feed; never append a live event to a
  // paginated list or the same row would appear twice.
  useRealtimeEvent(["activity"], () => void load(), 250)

  const loadMore = () => {
    if (nextCursor && !loadingMore) {
      setLoadingMore(true)
      load(nextCursor)
    }
  }

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <Heading level={2}>{t("activity.title")}</Heading>
          <p>{t("activity.subtitle")}</p>
        </div>
        <Clock3 size={18} strokeWidth={1.5} />
      </div>

      {loading ? (
        <div className="p-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="mb-3 h-12 w-full animate-pulse rounded-lg border border-line bg-ivory-2"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Empty icon={Clock3} title={t("activity.empty")}>
          {t("activity.emptyBody")}
        </Empty>
      ) : (
        <>
          <ul className="activity-list">
            {items.map((a) => (
              <li key={a.id}>
                <span>{timeAgo(a.createdAt, lang)}</span>
                <div>
                  <p>{a.message}</p>
                  <p className="field-hint">{a.user?.name || a.type}</p>
                </div>
              </li>
            ))}
          </ul>
          {hasMore && (
            <div className="panel-foot">
              <Button
                variant="secondary"
                onClick={loadMore}
                disabled={loadingMore}
              >
                {loadingMore ? t("common.loading") : t("activity.loadMore")}
                <ChevronDown size={14} />
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  )
}
