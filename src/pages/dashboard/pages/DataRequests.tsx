import { useCallback, useEffect, useState } from "react"
import { Plus, Search, FileText, Download, Trash2, RefreshCw, AlertTriangle } from "lucide-react"

import { api, type DataSubjectRequest, type DataRequestType } from "@/lib/api"
import { useRealtimeEvent } from "@/lib/realtime"
import { useToastActions } from "../ui"
import { Pagination } from "../components/Pagination"

import { Badge, Button, Field, Heading, Input, Modal, Select, Textarea } from "../ui"
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui"
import { Empty } from "../shared"
import { useDashboardLang } from "../i18n"

const STATUS_TONES: Record<DataSubjectRequest["status"], "neutral" | "warning" | "success" | "brand" | "error"> = {
  PENDING: "warning",
  IN_PROGRESS: "brand",
  COMPLETED: "success",
  REJECTED: "error",
}

const PAGE_SIZE = 20

export function DataRequestsPage({ canEdit }: { canEdit: boolean }) {
  const { t, lang, errorMessage } = useDashboardLang()
  const [requests, setRequests] = useState<DataSubjectRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  const [showCreate, setShowCreate] = useState(false)
  const [editing, setEditing] = useState<DataSubjectRequest | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<DataSubjectRequest | null>(null)

  const [formData, setFormData] = useState<{
    type: DataRequestType
    email: string
    name: string
    details: string
  }>({
    type: "ACCESS",
    email: "",
    name: "",
    details: "",
  })
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  const { success, error: toastError } = useToastActions()

  const typeLabel = (type: DataRequestType) => t(`dr.type.${type}`)
  const statusText = (status: DataSubjectRequest["status"]) => t(`dr.status.${status}`)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.dataRequests({
        search: search || undefined,
        status: statusFilter || undefined,
        page,
        pageSize: PAGE_SIZE,
      })
      setRequests(res.items)
      setTotalPages(res.pagination.totalPages)
      setTotal(res.pagination.total)
    } catch (e) {
      toastError(errorMessage(e))
    } finally {
      setLoading(false)
    }
    /* toastError is intentionally omitted: it is recreated on every render. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter, page, errorMessage])

  useEffect(() => {
    if (canEdit) {
      void load()
    } else {
      setLoading(false)
    }
  }, [load, canEdit])

  // Public submissions, email verification and admin edits all change this
  // list. Keep the current form untouched while it is being filled in.
  useRealtimeEvent(
    ["dataRequests"],
    () => {
      if (!canEdit || showCreate || editing || deleteConfirm || deleting) return
      void load()
    },
    250,
  )

  const validateForm = () => {
    const errors: Record<string, string> = {}
    if (!formData.email) errors.email = t("dr.errEmailRequired")
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) errors.email = t("dr.errEmailInvalid")
    if (!formData.type) errors.type = t("dr.errTypeRequired")
    if (formData.type === "RECTIFICATION" && !formData.details) {
      errors.details = t("dr.errRectificationDetails")
    }
    if (formData.type === "ERASURE" && !formData.details) {
      errors.details = t("dr.errErasureDetails")
    }
    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateForm()) return

    setFormData((prev) => ({ ...prev, email: prev.email.trim() }))

    try {
      if (editing) {
        await api.dataRequestUpdate(editing.id, formData)
        success(t("dr.updated"))
      } else {
        await api.dataRequestCreate(formData)
        success(t("dr.submitted"))
      }
      setShowCreate(false)
      setEditing(null)
      setFormData({ type: "ACCESS", email: "", name: "", details: "" })
      setFormErrors({})
      await load()
    } catch (e) {
      toastError(errorMessage(e))
    }
  }

  const handleDelete = async (id: string) => {
    const req = requests.find(r => r.id === id)
    if (req) {
      setDeleteConfirm(req)
      return
    }
  }

  const confirmDelete = async () => {
    if (!deleteConfirm) return
    setDeleting(deleteConfirm.id)
    try {
      await api.dataRequestDelete(deleteConfirm.id)
      success(t("dr.deleted"))
      await load()
    } catch (e) {
      toastError(errorMessage(e))
    } finally {
      setDeleting(null)
      setDeleteConfirm(null)
    }
  }

  const openCreate = () => {
    setEditing(null)
    setFormData({ type: "ACCESS", email: "", name: "", details: "" })
    setFormErrors({})
    setShowCreate(true)
  }

  const openEdit = (request: DataSubjectRequest) => {
    setEditing(request)
    setFormData({
      type: request.type,
      email: request.email,
      name: request.name ?? "",
      details: request.details ?? "",
    })
    setFormErrors({})
    setShowCreate(true)
  }

  const exportRequest = async (request: DataSubjectRequest) => {
    try {
      // Trigger a data export for this request
      const data = await api.dataRequestExport(request.id)

      // Create and download the export file
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `terramorph-data-export-${request.id}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      success(t("dr.exported", { email: request.email }))
    } catch (e) {
      toastError(errorMessage(e))
    }
  }

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <Heading level={2}>{t("dr.title")}</Heading>
          <p>{t("dr.subtitle")}</p>
        </div>
        {canEdit && (
          <Button variant="primary" onClick={openCreate}>
            <Plus size={15} /> {t("dr.newRequest")}
          </Button>
        )}
      </div>

      <div className="collection-toolbar">
        <div className="search-field">
          <Search size={16} />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("dr.search")}
            aria-label={t("dr.searchAria")}
          />
        </div>
        <Field label={t("dr.status")}>
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
          >
            <option value="">{t("dr.allStatuses")}</option>
            <option value="PENDING">{t("dr.status.PENDING")}</option>
            <option value="IN_PROGRESS">{t("dr.status.IN_PROGRESS")}</option>
            <option value="COMPLETED">{t("dr.status.COMPLETED")}</option>
            <option value="REJECTED">{t("dr.status.REJECTED")}</option>
          </Select>
        </Field>
      </div>

      {loading && requests.length === 0 ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-10 w-full animate-pulse bg-ivory-2 rounded" />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <Empty icon={FileText} title={t("dr.empty")}>
          <p>{t("dr.emptyBody")}</p>
          {canEdit && (
            <Button className="mt-2" onClick={openCreate}>
              <Plus size={15} /> {t("dr.firstRequest")}
            </Button>
          )}
        </Empty>
      ) : (
        <>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("dr.colType")}</TableHead>
                  <TableHead>{t("dr.colEmail")}</TableHead>
                  <TableHead>{t("dr.colName")}</TableHead>
                  <TableHead>{t("dr.colStatus")}</TableHead>
                  <TableHead>{t("dr.colCreated")}</TableHead>
                  <TableHead>{t("dr.colActions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((req) => (
                  <TableRow key={req.id}>
                    <TableCell>
                      <span className="font-medium text-navy">{typeLabel(req.type)}</span>
                    </TableCell>
                    <TableCell>{req.email}</TableCell>
                    <TableCell>{req.name ?? "—"}</TableCell>
                    <TableCell>
                      <Badge tone={STATUS_TONES[req.status]}>
                        {statusText(req.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-[10px] tracking-wide text-slate-strong">
                      {new Date(req.createdAt).toLocaleDateString(
                        lang === "ar" ? "ar-EG" : "en-GB",
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {canEdit && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(req)}
                            aria-label={t("dr.edit", { type: typeLabel(req.type) })}
                          >
                            <FileText size={14} />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => exportRequest(req)}
                          aria-label={t("dr.export")}
                        >
                          <Download size={14} />
                        </Button>
                        {canEdit && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-danger"
                            disabled={deleting === req.id || (deleteConfirm !== null && deleteConfirm.id !== req.id)}
                            onClick={() => handleDelete(req.id)}
                            aria-label={t("dr.delete", { type: typeLabel(req.type) })}
                          >
                            {deleteConfirm?.id === req.id ? (
                              <>
                                <AlertTriangle size={14} className="animate-pulse" /> {t("dr.confirm")}
                              </>
                            ) : deleting === req.id ? (
                              <RefreshCw size={14} className="animate-spin" />
                            ) : (
                              <Trash2 size={14} />
                            )}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
            total={total}
            disabled={loading}
          />
        </>
      )}

      {showCreate && (
        <Modal
          title={editing ? t("dr.editRequest") : t("dr.newDataRequest")}
          onClose={() => {
            setShowCreate(false)
            setEditing(null)
            setFormData({ type: "ACCESS", email: "", name: "", details: "" })
            setFormErrors({})
          }}
          wide
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label={t("dr.requestType")} error={formErrors.type} required>
              <Select
                value={formData.type}
                onChange={(e) => setFormData((prev) => ({ ...prev, type: e.target.value as DataRequestType }))}
              >
                {(["ACCESS", "RECTIFICATION", "ERASURE", "RESTRICTION", "PORTABILITY", "OBJECTION", "WITHDRAW_CONSENT"] as DataRequestType[]).map((type) => (
                  <option key={type} value={type}>{typeLabel(type)}</option>
                ))}
              </Select>
            </Field>

            <Field label="Email" error={formErrors.email} required>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="you@example.com"
              />
            </Field>

            <Field label={t("dr.name")} error={formErrors.name}>
              <Input
                value={formData.name}
                onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                placeholder={t("dr.fullName")}
              />
            </Field>

            <Field label={t("dr.details")} error={formErrors.details} hint={t("dr.detailsHint")}>
              <Textarea
                rows={4}
                value={formData.details}
                onChange={(e) => setFormData((prev) => ({ ...prev, details: e.target.value }))}
                placeholder={t("dr.detailsPlaceholder")}
              />
            </Field>

            <div className="flex justify-end gap-2 pt-4 border-t border-line">
              <Button type="button" variant="secondary" onClick={() => setShowCreate(false)}>
                {t("dr.cancel")}
              </Button>
              <Button type="submit" variant="primary" disabled={loading}>
                {editing ? t("dr.saveChanges") : t("dr.submitRequest")}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {deleteConfirm && (
        <Modal
          title={t("dr.confirmDelete")}
          onClose={() => setDeleteConfirm(null)}
          wide
        >
          <div className="space-y-4">
            <p>{t("dr.deleteQuestion")}</p>
            <p className="text-sm text-navy-2">
              <strong>{t("dr.typeLabel")}</strong> {typeLabel(deleteConfirm.type)} &nbsp;|&nbsp;
              <strong>{t("dr.emailLabel")}</strong> {deleteConfirm.email}
            </p>
            <p className="text-sm text-slate">
              {t("dr.cannotUndo")}
            </p>
            <div className="flex justify-end gap-2 pt-4 border-t border-line">
              <Button type="button" variant="secondary" onClick={() => setDeleteConfirm(null)}>
                {t("dr.cancel")}
              </Button>
              <Button type="button" variant="secondary" disabled={deleting === deleteConfirm?.id} onClick={confirmDelete}>
                {deleting === deleteConfirm?.id ? (
                  <span className="flex items-center gap-2"><RefreshCw size={14} className="animate-spin" /> {t("dr.deleting")}</span>
                ) : (
                  t("dr.deleteRequest")
                )}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  )
}

export default DataRequestsPage
