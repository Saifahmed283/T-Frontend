import { useCallback, useEffect, useMemo, useState } from "react"

import {
  ArrowRight,
  ChevronRight,
  LockKeyhole,
} from "lucide-react"

import { useRealtimeEvent } from "@/lib/realtime"
import { useWorkspace } from "../hooks/useWorkspace"
import { useDashboardTheme } from "../theme"
import { useDashboardLang } from "../i18n"
import "@/styles/dashboard.css"
import { collections, type Collection } from "../content-model"
import { Alert, Button, Heading, ToastProvider } from "../ui"
import { ContentEditor } from "../ContentEditor"
import {
  navGroups,
  collectionIdByKind,
} from "../shared"
import { useHashNavigation } from "./useHashNavigation"
import { WorkspaceSidebar } from "./WorkspaceSidebar"
import { WorkspaceTopbar } from "./WorkspaceTopbar"
import { WorkspaceModals } from "./WorkspaceModals"
import { WorkspaceRouter } from "./WorkspaceRouter"
import { groupLabel, navLabel, collectionDescription } from "./helpers"

/**
 * Workspace — the authenticated shell at /dashboard.
 *
 * Only the chrome lives here: the navy spine, the topbar, the page heading and
 * the global modals. Each page owns its own layout under ./pages. The session
 * probe runs once in pages/dashboard/+Page.tsx and is passed in, so the shell
 * never fires a second round of requests and there is no signed-out branch to
 * keep in sync.
 */
export function WorkspaceShell({ ws }: { ws: ReturnType<typeof useWorkspace> }) {
  const { data, loading, refreshing, error, reload, logout } = ws
  const { theme, toggleTheme } = useDashboardTheme()
  const { t, pick, dir, lang, setLang } = useDashboardLang()

  const { page, navigate } = useHashNavigation()

  const [contentOpen, setContentOpen] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [modal, setModal] = useState<
    "search" | "help" | "notifications" | "create" | null
  >(null)
  const [editor, setEditor] = useState<{
    collectionId: string
    itemId?: string
  } | null>(null)
  const [query, setQuery] = useState("")
  const [group, setGroup] = useState("All collections")
  const [sort, setSort] = useState("default")
  const [collectionRefreshKey, setCollectionRefreshKey] = useState(0)

  /* One subscription for the shell. Any change to the shared workspace feeds
     re-reads the summary and re-keys the collection list. Pages with their own
     loaders (media, inbox, members, …) subscribe to their own feeds below. */
  const sharedFeeds: Array<"content" | "counts" | "workflow" | "activity" | "settings" | "members" | "session"> = [
    "content",
    "counts",
    "workflow",
    "activity",
    "settings",
    "members",
    "session",
  ]
  useRealtimeEvent(
    sharedFeeds,
    () => {
      void reload()
      setCollectionRefreshKey((key) => key + 1)
    },
    250,
  )

  /* Hash-based deep links (#/overview, #/cases, #/media, …) are now handled by
     useHashNavigation; this legacy listener is kept for backward compat. */
  useEffect(() => {
    const validPages = new Set([
      "overview",
      "content",
      "workflow",
      "media",
      "website",
      "submissions",
      "data-requests",
      "users",
      "activity",
      "settings",
      ...collections.map((c) => c.id),
    ])

    const readHash = () => {
      const hash = window.location.hash.slice(1)
      const pageFromHash = hash.split("/")[0] || "overview"
      if (validPages.has(pageFromHash)) {
        // Note: useHashNavigation already manages page state; this is a
        // backward-compat shim that only fires on initial load.
      }
    }

    readHash()
    window.addEventListener("hashchange", readHash)
    return () => window.removeEventListener("hashchange", readHash)
  }, [])

  /* Keyboard shortcuts */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k" &&
        !editor &&
        !modal
      ) {
        event.preventDefault()
        setQuery("")
        setModal("search")
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [editor, modal])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileNav(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const counts = data?.contentCounts ?? null
  const currentCollection = collections.find((c) => c.id === page)
  const isCollectionPage = Boolean(currentCollection) && page !== "content"

  /* Filtered/sorted collection list for the content page and sidebar submenu */
  const visibleCollections = useMemo(() => {
    let list = collections.filter(
      (c) =>
        `${c.name} ${c.description}`
          .toLowerCase()
          .includes(query.toLowerCase()) &&
        (group === "All collections" || c.group === group),
    )
    if (sort !== "default")
      list = [...list].sort((a, b) =>
        sort === "az"
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name),
      )
    return list
  }, [query, group, sort])

  /* Heading configuration */
  const heading = useMemo(() => {
    if (currentCollection) {
      return {
        eyebrow: groupLabel(currentCollection.group, t).toUpperCase(),
        title: navLabel(page, t, page),
        body: collectionDescription(currentCollection, t),
      }
    }
    if (page === "overview") {
      return {
        eyebrow: t("chrome.overviewEyebrow").toUpperCase(),
        title: t("chrome.overviewTitle"),
        body: t("chrome.overviewBody"),
      }
    }
    return {
      eyebrow: t("chrome.websiteEyebrow"),
      title: navLabel(page, t, page),
      body: t("chrome.websiteBody"),
    }
  }, [page, currentCollection, t])

  const sessionName = data?.session?.user.name ?? t("nav.workspace")
  const sessionRole = data?.session?.role ?? "member"

  const openEditor = useCallback((collectionId: string, itemId?: string) => {
    if (!collections.some((c) => c.id === collectionId)) return
    setEditor({ collectionId, itemId })
    setModal(null)
  }, [collections])

  const closeEditor = useCallback(() => setEditor(null), [])

  const afterSave = useCallback(
    (itemId?: string) => {
      setCollectionRefreshKey((k) => k + 1)
      void reload()
      setEditor((prev) =>
        itemId && prev ? { collectionId: prev.collectionId, itemId } : null,
      )
    },
    [reload],
  )

  const afterChange = useCallback(() => {
    setCollectionRefreshKey((k) => k + 1)
    void reload()
  }, [reload])

  const openCollectionItem = useCallback(
    (itemId: string) => {
      if (currentCollection) openEditor(currentCollection.id, itemId)
    },
    [currentCollection, openEditor],
  )

  const createCollectionItem = useCallback(() => {
    if (currentCollection) openEditor(currentCollection.id)
  }, [currentCollection, openEditor])

  const openWorkflowItem = useCallback(
    (item: { id: string; kind: string }) => {
      const collectionId = collectionIdByKind[item.kind]
      if (collectionId) openEditor(collectionId, item.id)
    },
    [openEditor],
  )

  return (
    <div className="tm-workspace" data-theme={theme} lang={lang} dir={dir}>
      <ToastProvider>
        <div className="app-shell">
          {mobileNav && (
            <div className="nav-scrim" onClick={() => setMobileNav(false)} />
          )}

          <WorkspaceSidebar
            page={page}
            navigate={navigate}
            collections={collections}
            contentOpen={contentOpen}
            setContentOpen={setContentOpen}
            sidebarCollapsed={sidebarCollapsed}
            setSidebarCollapsed={setSidebarCollapsed}
            mobileNav={mobileNav}
            setMobileNav={setMobileNav}
            setModal={setModal}
            logout={logout}
            sessionName={sessionName}
            sessionRole={sessionRole}
            t={t}
            lang={lang}
          />

          <div className="main-shell">
            <WorkspaceTopbar
              title={heading.title}
              setMobileNav={setMobileNav}
              setModal={setModal}
              setLang={setLang}
              toggleTheme={toggleTheme}
              refreshing={refreshing}
              lang={lang}
              theme={theme}
              sessionName={sessionName}
              t={t}
              pick={pick}
            />

            <main>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">
                    TerraMorph CMS <span>/</span> {heading.eyebrow}
                  </div>
                  <Heading level={1}>{heading.title}</Heading>
                  <p>{heading.body}</p>
                </div>
                <Button
                  variant="primary"
                  onClick={() =>
                    currentCollection
                      ? openEditor(currentCollection.id)
                      : setModal("create")
                  }
                >
                  <ArrowRight size={16} />
                  {currentCollection
                    ? t("chrome.addItem", {
                        item: currentCollection.singular.toLowerCase(),
                      })
                    : t("chrome.createContent")}
                  <ChevronRight size={13} />
                </Button>
              </div>

              {error && (
                <Alert
                  tone="error"
                  title={t("chrome.loadError")}
                  body={error}
                  retry={reload}
                  retryLabel={t("chrome.retry")}
                />
              )}

              {loading && !data ? (
                <div className="metric-grid">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="metric-card">
                      <div className="h-3 w-24 animate-pulse rounded bg-ivory-2" />
                      <div className="mt-4 h-8 w-16 animate-pulse rounded bg-ivory-2" />
                    </div>
                  ))}
                </div>
              ) : (
                <WorkspaceRouter
                  page={page}
                  collections={collections}
                  visibleCollections={visibleCollections}
                  counts={counts}
                  query={query}
                  setQuery={setQuery}
                  group={group}
                  setGroup={setGroup}
                  sort={sort}
                  setSort={setSort}
                  onNavigate={navigate}
                  openCollectionItem={openCollectionItem}
                  createCollectionItem={createCollectionItem}
                  openWorkflowItem={openWorkflowItem}
                  data={data}
                  collectionRefreshKey={collectionRefreshKey}
                  t={t}
                />
              )}

              <footer className="main-footer">
                <span>
                  TerraMorph <span className="footer-dot">·</span> Leverage for Good.
                </span>
                <span>
                  <LockKeyhole size={11} />
                  {t("chrome.liveWorkspace")} <span className="footer-dot">·</span>{" "}
                  {t("chrome.signedIn")}
                </span>
              </footer>
            </main>
          </div>

          <WorkspaceModals
            modal={modal}
            collections={collections}
            query={query}
            setQuery={setQuery}
            navigate={navigate}
            setModal={setModal}
            data={data as any}
            t={t}
          />

          {editor &&
            (() => {
              const collection = collections.find((c) => c.id === editor.collectionId)
              if (!collection) return null
              return (
                <ContentEditor
                  key={`${editor.collectionId}:${editor.itemId ?? "new"}`}
                  collection={collection}
                  itemId={editor.itemId}
                  isApprover={data?.isApprover ?? false}
                  isAdmin={data?.isAdmin ?? false}
                  onClose={closeEditor}
                  onSaved={afterSave}
                  onChanged={afterChange}
                />
              )
            })()}
        </div>
      </ToastProvider>
    </div>
  )
}