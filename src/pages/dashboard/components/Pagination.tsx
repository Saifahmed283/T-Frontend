import { ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "../ui"
import { useDashboardLang } from "../i18n"

/**
 * One pagination control for every workspace list.
 *
 * Lists here are server-paginated: the caller owns the page number and simply
 * renders the result. Keeping the indicator, the buttons and the labels in one
 * place means long lists in Content, Media, Data Requests and Submissions all
 * behave — and read — identically in English and Arabic.
 */
export function Pagination({
  page,
  totalPages,
  onPageChange,
  total,
  disabled = false,
}: {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  total?: number
  /** In-flight request: prevents a second page load from stacking. */
  disabled?: boolean
}) {
  const { t } = useDashboardLang()
  if (totalPages <= 1) return null

  return (
    <div className="panel-foot tm-pagination">
      <span>
        {t("common.pageOf", { page, total: totalPages })}
        {total !== undefined ? ` · ${t("common.total", { total })}` : ""}
      </span>
      <div className="tm-pagination__actions">
        <Button
          variant="secondary"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1 || disabled}
          aria-label={t("common.previous")}
        >
          <ChevronLeft size={14} />
          <span className="pagination-label">{t("common.previous")}</span>
        </Button>
        <Button
          variant="secondary"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages || disabled}
          aria-label={t("common.next")}
        >
          <span className="pagination-label">{t("common.next")}</span>
          <ChevronRight size={14} />
        </Button>
      </div>
    </div>
  )
}
