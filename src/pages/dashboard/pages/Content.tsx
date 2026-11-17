import { ArrowRight, Search } from "lucide-react"

import type { ContentCounts } from "@/lib/api"

import type { Collection } from "../content-model"
import { Badge, Button, Heading, Input, Select } from "../ui"
import { collectionIcons, Empty, IconTile } from "../shared"
import { useDashboardLang } from "../i18n"

/* Content — the catalogue of collections, filterable by group and name. */

const GROUPS = ["All collections", "Evidence", "Knowledge", "Network", "Website"]

const GROUP_KEYS: Record<string, string> = {
  "All collections": "content.allCollections",
  Evidence: "group.Evidence",
  Knowledge: "group.Knowledge",
  Network: "group.Network",
  Website: "group.Website",
}

type Translate = (key: string, params?: Record<string, string | number>) => string

const label = (t: Translate, key: string, fallback: string) => {
  const value = t(key)
  return value === key ? fallback : value
}

export function ContentPage({
  collections,
  counts,
  query,
  setQuery,
  group,
  setGroup,
  sort,
  setSort,
  onNavigate,
}: {
  collections: Collection[]
  counts: ContentCounts | null
  query: string
  setQuery: (v: string) => void
  group: string
  setGroup: (v: string) => void
  sort: string
  setSort: (v: string) => void
  onNavigate: (id: string) => void
}) {
  const { t } = useDashboardLang()

  return (
    <section className="panel">
      <div className="collection-toolbar">
        <div className="search-field">
          <Search size={16} />
          <Input
            aria-label={t("content.search")}
            placeholder={t("content.searchPlaceholder")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Select
          aria-label={t("content.filterGroup")}
          value={group}
          onChange={(e) => setGroup(e.target.value)}
        >
          {GROUPS.map((g) => (
            /* Keep the English value as the filter key; only the label moves. */
            <option key={g} value={g}>
              {GROUP_KEYS[g] ? t(GROUP_KEYS[g]) : g}
            </option>
          ))}
        </Select>
        <Select
          aria-label={t("content.sort")}
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="default">{t("content.defaultOrder")}</option>
          <option value="az">A–Z</option>
          <option value="za">Z–A</option>
        </Select>
      </div>

      <div className="collection-grid">
        {collections.map((c) => (
          <Button
            variant="ghost"
            className="collection-card"
            key={c.id}
            onClick={() => onNavigate(c.id)}
          >
            <IconTile icon={collectionIcons[c.id]} />
            <Badge>{t(`group.${c.group}`)}</Badge>
            <Heading level={3}>{label(t, `collection.${c.id}`, c.name)}</Heading>
            <p>{label(t, `collectionDesc.${c.id}`, c.description)}</p>
            <span className="collection-card-foot">
              {t("content.records", {
                n: counts?.byKind?.[c.id]?.total ?? 0,
              })}
              <span>{t("content.manage")}</span>
              <ArrowRight size={14} />
            </span>
          </Button>
        ))}
      </div>

      {!collections.length && (
        <Empty icon={Search} title={t("content.noMatch")}>
          {t("content.noMatchBody")}
        </Empty>
      )}
    </section>
  )
}
