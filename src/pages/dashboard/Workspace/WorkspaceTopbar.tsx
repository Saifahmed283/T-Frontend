import {
  ArrowRight,
  Bell,
  Moon,
  Search,
  Sun,
} from "lucide-react"

import { Button } from "../ui"
import { RealtimeBadge } from "@/lib/realtime"
import { useDashboardLang } from "../i18n"

interface WorkspaceTopbarProps {
  title: string
  setMobileNav: (open: boolean) => void
  setModal: (modal: "search" | "notifications" | null) => void
  setLang: (lang: "en" | "ar") => void
  toggleTheme: () => void
  refreshing: boolean
  lang: "en" | "ar"
  theme: string
  sessionName: string
  t: (key: string, params?: Record<string, string | number>) => string
  pick: (en: string, ar: string) => string
}

export function WorkspaceTopbar({
  title,
  setMobileNav,
  setModal,
  setLang,
  toggleTheme,
  refreshing,
  lang,
  theme,
  sessionName,
  t,
  pick,
}: WorkspaceTopbarProps) {
  return (
    <header className="topbar">
      <div className="breadcrumb">
        <Button
          className="icon-button mobile-menu"
          variant="ghost"
          aria-label={t("chrome.openNav")}
          onClick={() => setMobileNav(true)}
        >
          <Search size={19} />
        </Button>
        <span className="desktop-breadcrumb">{t("chrome.breadcrumb")}</span>
        <span style={{ marginLeft: "0.25rem", marginRight: "0.25rem" }}>›</span>
        <span>{title}</span>
      </div>

      <div className="topbar-actions">
        <Button
          variant="ghost"
          className="global-search"
          onClick={() => setModal("search")}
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
            theme === "dark" ? t("chrome.themeLight") : t("chrome.themeDark")
          }
          title={
            theme === "dark" ? t("chrome.themeLight") : t("chrome.themeDark")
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
          {sessionName[0].toUpperCase()}
        </span>
      </div>
    </header>
  )
}