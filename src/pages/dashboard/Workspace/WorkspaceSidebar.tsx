import { useCallback } from "react"

import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  LockKeyhole,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
  X,
} from "lucide-react"

import type { Collection } from "../content-model"
import { Button } from "../ui"
import { navGroups } from "../shared"
import { groupLabel, navLabel } from "./helpers"
import { useDashboardLang } from "../i18n"

interface WorkspaceSidebarProps {
  page: string
  navigate: (id: string) => void
  collections: Collection[]
  contentOpen: boolean
  setContentOpen: (open: boolean) => void
  sidebarCollapsed: boolean
  setSidebarCollapsed: (collapsed: boolean) => void
  mobileNav: boolean
  setMobileNav: (open: boolean) => void
  setModal: (modal: "search" | "help" | "notifications" | "create" | null) => void
  logout: () => void
  sessionName: string
  sessionRole: string
  t: (key: string, params?: Record<string, string | number>) => string
  lang: string
}

export function WorkspaceSidebar({
  page,
  navigate,
  collections,
  contentOpen,
  setContentOpen,
  sidebarCollapsed,
  setSidebarCollapsed,
  mobileNav,
  setMobileNav,
  setModal,
  logout,
  sessionName,
  sessionRole,
  t,
  lang,
}: WorkspaceSidebarProps) {
  return (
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
                      collections.some((c) => c.id === page && c.id !== "audiences"))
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
                    {collections.filter((c) => c.id !== "audiences").map((c) => (
                      <Button
                        key={c.id}
                        variant="ghost"
                        className={page === c.id ? "sub-active" : ""}
                        onClick={() => navigate(c.id)}
                      >
                        {c.name}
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
          <span className="session-avatar">{sessionName[0]}</span>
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
            sidebarCollapsed ? t("chrome.expandSidebar") : t("chrome.collapseSidebar")
          }
          title={
            sidebarCollapsed ? t("chrome.expandSidebar") : t("chrome.collapseSidebar")
          }
          aria-expanded={!sidebarCollapsed}
          aria-controls="dashboard-sidebar"
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
        >
          {sidebarCollapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
        </Button>
      </div>
    </aside>
  )
}