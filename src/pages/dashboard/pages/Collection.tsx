import { useMemo, useState } from "react"
import { Check, ChevronRight, ListFilter, Plus, Search } from "lucide-react"

import type { ContentCounts } from "@/lib/api"
import { SkeletonRows } from "@/components/ui"

import { Pagination } from "../components/Pagination"
import type { Collection } from "../content-model"
import { useCollection } from "../hooks/useCollection"
import { Badge, Button, Field, Input } from "../ui"
import {
  collectionIcons,
  Empty,
  recordLanguages,
  statusLabel,
  statusTone,
} from "../shared"
import { useDashboardLang } from "../i18n"

/* Collections that have both geography and sector fields for server-side filtering. */
const COLLECTIONS_WITH_GEO_SECTOR = new Set(["cases", "publications", "instruments"])

export function CollectionPage({
  collection,
  counts,
  onOpenItem,
  onCreate,
  refreshKey,
}: {
  collection: Collection
  counts: ContentCounts | null
  onOpenItem: (itemId: string) => void
  onCreate: () => void
  refreshKey?: number
}) {
  const { t, lang } = useDashboardLang()
  const hasGeoSector = COLLECTIONS_WITH_GEO_SECTOR.has(collection.id)
  const {
    items,
    loading,
    error,
    status,
    setStatus,
    search,
    setSearch,
    geography,
    setGeography,
    sector,
    setSector,
    page,
    setPage,
    totalPages,
  } = useCollection(collection.id, refreshKey)

  const [filters, setFilters] = useState(false)
  const byStatus = counts?.byKind?.[collection.id]?.byStatus

  /* Keep raw status keys as filter values; only the visible label is localized
     so server-side filtering and saved state stay stable across languages. */
  const tabs = useMemo(
    () => [
      { key: "All", label: t("collection.allContent") },
      { key: "DRAFT", label: statusLabel("DRAFT", lang) },
      { key: "REVIEW", label: statusLabel("REVIEW", lang) },
      { key: "APPROVED", label: statusLabel("APPROVED", lang) },
      { key: "SCHEDULED", label: statusLabel("SCHEDULED", lang) },
      { key: "PUBLISHED", label: statusLabel("PUBLISHED", lang) },
      { key: "UNPUBLISHED", label: statusLabel("UNPUBLISHED", lang) },
      { key: "ARCHIVED", label: statusLabel("ARCHIVED", lang) },
    ],
    [t, lang],
  )

  return (
    <section className="panel">
      <div className="status-tabs">
        {tabs.map((tab) => (
          <Button
            key={tab.key}
            variant="ghost"
            className={(status ?? "All") === tab.key ? "selected" : ""}
            onClick={() =>
              setStatus(tab.key === "All" ? undefined : (tab.key as never))
            }
          >
            {tab.label}
            <span>
              {tab.key === "All"
                ? (counts?.byKind?.[collection.id]?.total ?? 0)
                : (byStatus?.[tab.key] ?? 0)}
            </span>
          </Button>
        ))}
      </div>

      <div className="collection-toolbar">
        <div className="search-field">
          <Search size={16} />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("collection.search", { name: collection.name.toLowerCase() })}
            aria-label={t("collection.searchAria", { name: collection.name })}
          />
        </div>
        {hasGeoSector && (
          <Button
            className={filters ? "selected" : ""}
            onClick={() => setFilters(!filters)}
            aria-expanded={filters}
          >
            <ListFilter size={15} />
            {t("collection.filters")}
            {filters && <Check size={13} />}
          </Button>
        )}
      </div>

      {filters && hasGeoSector && (
        <div className="expanded-filters">
          <Field label={t("collection.geography")}>
            <Input
              value={geography}
              onChange={(e) => setGeography(e.target.value)}
              placeholder={t("collection.filterGeography")}
            />
          </Field>
          <Field label={t("collection.sector")}>
            <Input
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              placeholder={t("collection.filterSector")}
            />
          </Field>
        </div>
      )}

      <div className="records-table-head">
        <span>{t("collection.colTitle")}</span>
        <span>{t("collection.colStatus")}</span>
        <span>{t("collection.colLanguages")}</span>
        <span>{t("collection.colLastUpdated")}</span>
      </div>

      {error && (
        <p className="panel-foot is-error" role="alert">
          {t(error)}
        </p>
      )}

      {loading && items.length === 0 ? (
        <SkeletonRows rows={5} />
      ) : items.length === 0 ? (
        <Empty
          icon={collectionIcons[collection.id]}
          title={t("collection.emptyTitle", { name: collection.name.toLowerCase() })}
          action={
            <Button className="mt-2" onClick={onCreate}>
              <Plus size={15} />
              {t("collection.add", { item: collection.singular.toLowerCase() })}
            </Button>
          }
        >
          {t("collection.emptyBody")}
        </Empty>
      ) : (
        <div>
          {items.map((it) => (
            <Button
              variant="ghost"
              key={it.id}
              onClick={() => onOpenItem(it.id)}
              className="item-row"
            >
              <div className="min-w-0">
                <p className="truncate">{it.title || t("common.untitled")}</p>
                <p className="truncate">/{it.slug}</p>
              </div>
              <div>
                <Badge tone={statusTone(it.status)}>{statusLabel(it.status, lang)}</Badge>
              </div>
              <div className="language-pills">
                {recordLanguages(it, collection).map((l) => (
                  <span key={l}>{l}</span>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] tracking-wide text-slate-strong">
                  {new Date(it.updatedAt).toLocaleDateString(
                    lang === "ar" ? "ar-EG" : "en-GB",
                  )}
                </span>
                <ChevronRight size={14} />
              </div>
            </Button>
          ))}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        disabled={loading}
      />
    </section>
  )
}
