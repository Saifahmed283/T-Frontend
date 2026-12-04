import { Heading } from "../ui"
import type { ContentItemDetail } from "@/lib/api"
import { useDashboardLang } from "../i18n"

interface ActivityHistoryProps {
  detail: ContentItemDetail | null
  lang: string
}

export function ActivityHistory({ detail, lang }: ActivityHistoryProps) {
  const { t } = useDashboardLang()

  if (!detail || detail.activities.length === 0) return null

  return (
    <div
      className="modal-body"
      style={{ borderTop: "1px solid var(--border)" }}
    >
      <Heading level={3}>{t("editor.history")}</Heading>
      <ul className="activity-list">
        {detail.activities.map((a) => (
          <li key={a.id}>
            <span>
              {new Date(a.createdAt).toLocaleString(
                lang === "ar" ? "ar-EG" : "en-GB",
              )}
            </span>
            <div>
              <p>{a.message}</p>
              {a.user && <p className="field-hint">{a.user.name}</p>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}