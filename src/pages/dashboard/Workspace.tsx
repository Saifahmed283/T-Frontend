import { memo, useCallback, useEffect, useMemo, useState } from "react"
import {
  ArrowRight,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Database,
  FolderOpen,
  LockKeyhole,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
  X,
} from "lucide-react"

import {
  RealtimeBadge,
  RealtimeProvider,
  useRealtimeEvent,
  type RealtimeFeed,
  type RealtimeIdentity,
} from "@/lib/realtime"

import { useWorkspace } from "./hooks/useWorkspace"
import { DashboardThemeProvider, useDashboardTheme } from "./theme"
import { DashboardLangProvider, useDashboardLang } from "./i18n"
import "@/styles/dashboard.css"
import { collections, type Collection } from "./content-model"
import { Alert, Button, Heading, Input, Modal, ToastProvider } from "./ui"
import { ContentEditor } from "./ContentEditor"
import {
  collectionIcons,
  collectionIdByKind,
  Empty,
  IconTile,
  initials,
  navGroups,
  pageNames,
  timeAgo,
} from "./shared"
import { OverviewPage } from "./pages/Overview"
import { ContentPage } from "./pages/Content"
import { CollectionPage } from "./pages/Collection"
import { WorkflowPage } from "./pages/Workflow"
import { MediaPage } from "./pages/Media"
import { WebsitePage } from "./pages/Website"
import { SubmissionsPage } from "./pages/Submissions"
import { DataRequestsPage } from "./pages/DataRequests"
import { UsersPage } from "./pages/Users"
import { ActivityPage } from "./pages/Activity"
import { SettingsPage } from "./pages/Settings"

/* The pages own page-local state. Memoising them keeps a shell-level change
   (opening the search modal, toggling the mobile nav) from re-rendering a table
   of records that did not change. */
const MemoOverview = memo(OverviewPage)
const MemoContent = memo(ContentPage)
const MemoCollection = memo(CollectionPage)
const MemoWorkflow = memo(WorkflowPage)
const MemoMedia = memo(MediaPage)
const MemoWebsite = memo(WebsitePage)
const MemoSubmissions = memo(SubmissionsPage)
const MemoDataRequests = memo(DataRequestsPage)
const MemoUsers = memo(UsersPage)
const MemoActivity = memo(ActivityPage)
const MemoSettings = memo(SettingsPage)

/* Navigation, page and collection labels all resolve through the shared
   catalog, so the shell, the breadcrumb and the page heading can never drift
   apart on a name between English and Arabic. */
type Translate = (key: string, params?: Record<string, string | number>) => string

const NAV_KEYS: Record<string, string> = {
  overview: "nav.overview",
  content: "nav.content",
  media: "nav.media",
  workflow: "nav.workflow",
  website: "nav.websiteSettings",
  audiences: "nav.audiences",
  submissions: "nav.submissions",
  "data-requests": "nav.dataRequests",
  users: "nav.users",
  activity: "nav.activity",
  settings: "nav.settings",
}

const GROUP_KEYS: Record<string, string> = {
  Workspace: "nav.workspace",
  Website: "nav.website",
  Management: "nav.management",
}

function navLabel(id: string, t: Translate, fallback: string) {
  return NAV_KEYS[id] ? t(NAV_KEYS[id]) : fallback
}

function groupLabel(title: string, t: Translate) {
  return GROUP_KEYS[title] ? t(GROUP_KEYS[title]) : title
}

const collectionName = (c: Collection, t: Translate) => t(`collection.${c.id}`)
const collectionDescription = (c: Collection, t: Translate) =>
  t(`collectionDesc.${c.id}`)

/* Workspace — the authenticated shell at /dashboard.

   Only the chrome lives here: the navy spine, the topbar, the page heading and
   the global modals. Each page owns its own layout under ./pages. The session
   probe runs once in pages/dashboard/+Page.tsx and is passed in, so the shell
   never fires a second round of requests and there is no signed-out branch to
   keep in sync. */

function WorkspaceShell({ ws }: { ws: ReturnType<typeof useWorkspace> }) {
  const { data, loading, refreshing, error, reload, logout } = ws
  const { theme, toggleTheme } = useDashboardTheme()
  const { t, pick, dir, lang, setLang } = useDashboardLang()

  const [page, setPage] = useState("overview")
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
  const sharedFeeds: RealtimeFeed[] = [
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

  /* Hash-based deep links (#/overview, #/cases, #/media, …).
     On mount, read the initial hash. Then listen for hashchange so back/forward
     and direct links work without a router library. */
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
        setPage(pageFromHash)
        setContentOpen(pageFromHash === "content")
        setQuery("")
      }
    }

    readHash()
    window.addEventListener("hashchange", readHash)
    return () => window.removeEventListener("hashchange", readHash)
  }, [])

  const counts = data?.contentCounts ?? null
  const currentCollection = collections.find((c) => c.id === page)
  const isCollectionPage = Boolean(currentCollection) && page !== "content"

  const navigate = useCallback((id: string) => {
    setPage(id)
    setMobileNav(false)
    setQuery("")
    window.location.hash = id
    window.scrollTo({ top: 0, behavior: "smooth" })
  }, [])

  const openEditor = useCallback((collectionId: string, itemId?: string) => {
    if (!collections.some((c) => c.id === collectionId)) return
    setEditor({ collectionId, itemId })
    setModal(null)
  }, [])
  const closeEditor = useCallback(() => setEditor(null), [])
  const afterSave = useCallback(
    (itemId?: string) => {
      setCollectionRefreshKey((k) => k + 1)
      void reload()
      /* A freshly created record stays open so publishing is one click away. */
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

  /* Stable callbacks for the memoised pages: an inline arrow would change on
     every shell render and defeat the memo comparison. */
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

  const heading = currentCollection
    ? {
        eyebrow: groupLabel(currentCollection.group, t).toUpperCase(),
        title: collectionName(currentCollection, t),
        body: collectionDescription(currentCollection, t),
      }
    : page === "overview"
      ? {
          eyebrow: t("chrome.overviewEyebrow").toUpperCase(),
          title: t("chrome.overviewTitle"),
          body: t("chrome.overviewBody"),
        }
      : {
          eyebrow: t("chrome.websiteEyebrow"),
          title: navLabel(page, t, pageNames[page] ?? page),
          body: t("chrome.websiteBody"),
        }

  const sessionName = data?.session?.user.name ?? t("nav.workspace")
  const sessionRole = data?.session?.role ?? "member"

  return (
    <div className="tm-workspace" data-theme={theme} lang={lang} dir={dir}>
      <ToastProvider>
        <div className="app-shell">
          {mobileNav && (
            <div className="nav-scrim" onClick={() => setMobileNav(false)} />
          )}

          <aside
            id="dashboard-sidebar"
            className={`sidebar ${mobileNav ? "sidebar-open" : ""} ${
              sidebarCollapsed ? "sidebar-collapsed" : ""
            }`}
          >
          <div className="brand">
            <div className="brand-expanded">
              <img
                className="brand-logo-expanded"
                src="/letters.svg"
                alt="TerraMorph"
                width={220}
                height={73}
              />
            </div>
            <div className="brand-collapsed">
              <img
                className="brand-logo-collapsed"
                src="/logo.svg"
                alt="TerraMorph"
                width={40}
                height={40}
              />
            </div>
          </div>

          <nav aria-label={t("chrome.breadcrumb")}>
            {navGroups.map((g) => (
              <div className="nav-group" key={g.title}>
                <div className="nav-label">{groupLabel(g.title, t)}</div>
                {g.items.map((item) => (
                  <div key={item.id}>
                    <Button
                      variant="ghost"
                      className={`nav-item ${
                        page === item.id ||
                        (item.id === "content" &&
                          currentCollection &&
                          currentCollection.id !== "audiences")
                          ? "active"
                          : ""
                      }`}
                      aria-current={page === item.id ? "page" : undefined}
                      onClick={() => {
                        navigate(item.id)
                        if (item.id === "content") setContentOpen(!contentOpen)
                      }}
                    >
                      <item.icon size={17} strokeWidth={1.6} />
                      <span>{navLabel(item.id, t, item.label)}</span>
                      {item.expandable && (
                        <ChevronDown
                          size={13}
                          className={contentOpen ? "rotate" : ""}
                        />
                      )}
                    </Button>

                    {item.id === "content" && contentOpen && (
                      <div className="nav-submenu">
                        {collections
                          .filter((c) => c.id !== "audiences")
                          .map((c) => (
                            <Button
                              key={c.id}
                              variant="ghost"
                              className={page === c.id ? "sub-active" : ""}
                              onClick={() => navigate(c.id)}
                            >
                              {collectionName(c, t)}
                            </Button>
                          ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </nav>

          <div className="sidebar-bottom">
            <Button
              variant="ghost"
              className="help-link"
              aria-label={t("nav.help")}
              title={t("nav.help")}
              onClick={() => setModal("help")}
            >
              <CircleHelp size={17} />
              <span>{t("nav.help")}</span>
            </Button>

            <div className="session-card">
              <span className="session-avatar">{initials(sessionName)}</span>
              <div>
                <strong>{sessionName}</strong>
                <span>{sessionRole}</span>
              </div>
              <Button
                variant="ghost"
                className="icon-button"
                aria-label={t("chrome.signOut")}
                title={t("chrome.signOut")}
                onClick={() => void logout()}
              >
                <X size={15} />
              </Button>
            </div>

            <Button
              variant="ghost"
              className={`collapse-toggle ${sidebarCollapsed ? "collapsed" : ""}`}
              aria-label={
                t(sidebarCollapsed ? "chrome.expandSidebar" : "chrome.collapseSidebar")
              }
              title={t(sidebarCollapsed ? "chrome.expandSidebar" : "chrome.collapseSidebar")}
              aria-expanded={!sidebarCollapsed}
              aria-controls="dashboard-sidebar"
              onClick={() => setSidebarCollapsed((v) => !v)}
            >
              {sidebarCollapsed ? (
                <ChevronRight size={15} />
              ) : (
                <ChevronLeft size={15} />
              )}
            </Button>
          </div>
        </aside>

        <div className="main-shell">
          <header className="topbar">
            <div className="breadcrumb">
              <Button
                className="icon-button mobile-menu"
                variant="ghost"
                aria-label={t("chrome.openNav")}
                onClick={() => setMobileNav(true)}
              >
                <Menu size={19} />
              </Button>
              <span className="desktop-breadcrumb">{t("chrome.breadcrumb")}</span>
              <ChevronRight size={13} />
              <span>{heading.title}</span>
            </div>

            <div className="topbar-actions">
              <Button
                variant="ghost"
                className="global-search"
                onClick={() => {
                  setQuery("")
                  setModal("search")
                }}
              >
                <Search size={15} />
                <span>{t("chrome.search")}</span>
                <kbd>⌘ K</kbd>
              </Button>
              {refreshing && (
                <span className="sync-chip" role="status" aria-live="polite">
                  <span className="sync-chip__dot" aria-hidden="true" />
                  {t("chrome.syncing")}
                </span>
              )}
              <RealtimeBadge />
              <span className="topbar-divider" />
              <Button
                variant="ghost"
                className="language-toggle"
                onClick={() => setLang(lang === "en" ? "ar" : "en")}
                aria-label={pick("Switch to Arabic", "التبديل إلى الإنجليزية")}
                title={pick("Switch to Arabic", "التبديل إلى الإنجليزية")}
              >
                {t("chrome.language")}
              </Button>
              <Button
                variant="ghost"
                className="icon-button theme-toggle"
                onClick={toggleTheme}
                aria-label={
                  t(theme === "dark" ? "chrome.themeLight" : "chrome.themeDark")
                }
                title={
                  t(theme === "dark" ? "chrome.themeLight" : "chrome.themeDark")
                }
              >
                {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              </Button>
              <Button
                variant="ghost"
                className="view-website"
                onClick={() => window.open("/", "_blank")}
              >
                {t("chrome.viewWebsite")}
                <ArrowRight size={14} />
              </Button>
              <Button
                variant="ghost"
                className="icon-button notification-button"
                onClick={() => setModal("notifications")}
                aria-label={t("chrome.notifications")}
              >
                <Bell size={18} />
              </Button>
              <span className="preview-avatar" title={`${t("chrome.signedIn")}: ${sessionName}`}>
                {initials(sessionName)}
              </span>
            </div>
          </header>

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
                <Plus size={16} />
                {currentCollection
                  ? t("chrome.addItem", {
                      item: collectionName(currentCollection, t).toLowerCase(),
                    })
                  : t("chrome.createContent")}
                <ChevronDown size={13} />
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
            ) : page === "overview" ? (
              <MemoOverview
                counts={counts}
                board={data?.workflowBoard ?? null}
                onNavigate={navigate}
              />
            ) : page === "content" ? (
              <MemoContent
                collections={visibleCollections}
                counts={counts}
                query={query}
                setQuery={setQuery}
                group={group}
                setGroup={setGroup}
                sort={sort}
                setSort={setSort}
                onNavigate={navigate}
              />
            ) : isCollectionPage && currentCollection ? (
              <MemoCollection
                key={currentCollection.id}
                collection={currentCollection}
                counts={counts}
                onOpenItem={openCollectionItem}
                onCreate={createCollectionItem}
                refreshKey={collectionRefreshKey}
              />
            ) : page === "workflow" ? (
              <MemoWorkflow
                board={data?.workflowBoard ?? null}
                onOpenItem={openWorkflowItem}
                isApprover={data?.isApprover ?? false}
                onChanged={reload}
              />
            ) : page === "media" ? (
              <MemoMedia canEdit={data?.isAdmin ?? false} />
            ) : page === "website" ? (
              <MemoWebsite canEdit={(data?.isAdmin ?? false) || (data?.session?.role === "lead")} />
            ) : page === "submissions" ? (
              <MemoSubmissions isAdmin={data?.isAdmin ?? false} />
            ) : page === "data-requests" ? (
              <MemoDataRequests canEdit={data?.isAdmin ?? false} />
            ) : page === "users" ? (
              <MemoUsers canEdit={data?.isAdmin ?? false} />
            ) : page === "activity" ? (
              <MemoActivity />
            ) : (
              <MemoSettings session={data?.session ?? null} />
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

        {modal === "create" && (
          <Modal
            title={t("modal.createTitle")}
            onClose={() => setModal(null)}
            wide
          >
            <div className="modal-body">
              <p>{t("modal.createBody")}</p>
              <div className="create-options">
                {collections.map((c) => (
                  <Button
                    variant="ghost"
                    key={c.id}
                    onClick={() => openEditor(c.id)}
                  >
                    <IconTile icon={collectionIcons[c.id]} />
                    <div>
                      <strong>{collectionName(c, t)}</strong>
                      <span>{collectionDescription(c, t)}</span>
                    </div>
                    <ChevronRight size={15} />
                  </Button>
                ))}
              </div>
            </div>
          </Modal>
        )}

        {modal === "search" && (
          <Modal title={t("chrome.search")} onClose={() => setModal(null)}>
            <div className="modal-body">
              <div className="search-field modal-search">
                <Search size={17} />
                <Input
                  autoFocus
                  placeholder={t("chrome.searchPlaceholder")}
                  aria-label={t("chrome.searchPlaceholder")}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <div className="search-results">
                {collections
                  .filter((c) =>
                    c.name.toLowerCase().includes(query.toLowerCase()),
                  )
                  .map((c) => (
                    <Button
                      variant="ghost"
                      key={c.id}
                      onClick={() => {
                        navigate(c.id)
                        setModal(null)
                      }}
                    >
                      <FolderOpen size={15} />
                      {collectionName(c, t)}
                      <ArrowRight size={14} />
                    </Button>
                  ))}
              </div>
            </div>
          </Modal>
        )}

        {modal === "notifications" && (
          <Modal title={t("chrome.notifications")} onClose={() => setModal(null)}>
            {data?.activity.items && data.activity.items.length > 0 ? (
              <div className="modal-body">
                <ul className="activity-list">
                  {data.activity.items.slice(0, 8).map((a) => (
                    <li key={a.id}>
                      <span>{timeAgo(a.createdAt)}</span>
                      <div>
                        <p>{a.message}</p>
                        {a.user?.name && (
                          <p className="field-hint">
                            {a.user.name}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <Empty icon={Bell} title={t("modal.notificationsEmpty")}>
                {t("modal.notificationsBody")}
              </Empty>
            )}
          </Modal>
        )}

        {modal === "help" && (
          <Modal title={t("modal.guideTitle")} onClose={() => setModal(null)}>
            <div className="modal-body">
              <p>{t("modal.guideBody")}</p>
              <ol className="guide-list">
                <li>
                  <strong>{t("modal.guide1")}</strong>
                  <p>{t("modal.guide1Body")}</p>
                </li>
                <li>
                  <strong>{t("modal.guide2")}</strong>
                  <p>{t("modal.guide2Body")}</p>
                </li>
                <li>
                  <strong>{t("modal.guide3")}</strong>
                  <p>{t("modal.guide3Body")}</p>
                </li>
              </ol>
            </div>
          </Modal>
        )}
      </div>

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
      </ToastProvider>
    </div>
  )
}

export default function Workspace({
  ws,
}: {
  ws: ReturnType<typeof useWorkspace>
}) {
  const session = ws.data?.session
  const identity = useMemo<RealtimeIdentity | null>(
    () =>
      session
        ? {
            workspaceId: session.workspace.id,
            workspaceSlug: session.workspace.slug,
            userId: session.user.id,
          }
        : null,
    [session],
  )

  return (
    <RealtimeProvider identity={identity}>
      <DashboardThemeProvider>
        <DashboardLangProvider>
          <WorkspaceShell ws={ws} />
        </DashboardLangProvider>
      </DashboardThemeProvider>
    </RealtimeProvider>
  )
}
