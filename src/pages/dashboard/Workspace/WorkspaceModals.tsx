import {
  Bell,
  ChevronRight,
  FolderOpen,
} from "lucide-react"

import type { Collection } from "../content-model"
import { Button, Heading, Input, Modal } from "../ui"
import { Empty } from "../shared"
import { useDashboardLang } from "../i18n"

interface WorkspaceModalsProps {
  modal: "create" | "search" | "notifications" | "help" | null
  collections: Collection[]
  query: string
  setQuery: (q: string) => void
  navigate: (id: string) => void
  setModal: (modal: "create" | "search" | "notifications" | "help" | null) => void
  data: {
    activity?: {
      items: Array<{
        id: string
        createdAt: string
        message: string
        user?: { name: string }
      }>
    }
  } | null
  t: (key: string, params?: Record<string, string | number>) => string
}

export function WorkspaceModals({
  modal,
  collections,
  query,
  setQuery,
  navigate,
  setModal,
  data,
  t,
}: WorkspaceModalsProps) {
  return (
    <>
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
                  onClick={() => navigate(c.id)}
                >
                  <div>
                    <strong>{c.name}</strong>
                    <span>{c.description}</span>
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
                    {c.name}
                    <ChevronRight size={14} />
                  </Button>
                ))}
            </div>
          </div>
        </Modal>
      )}

      {modal === "notifications" && (
        <Modal title={t("chrome.notifications")} onClose={() => setModal(null)}>
          {data?.activity?.items && data.activity.items.length > 0 ? (
            <div className="modal-body">
              <ul className="activity-list">
                {data.activity.items.slice(0, 8).map((a) => (
                  <li key={a.id}>
                    <span>{new Date(a.createdAt).toLocaleString()}</span>
                    <div>
                      <p>{a.message}</p>
                      {a.user?.name && (
                        <p className="field-hint">{a.user.name}</p>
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
    </>
  )
}