import { useState } from "react"

import { api } from "@/lib/api"
import { useToastActions } from "../ui"

import { Button, Field, Heading, Input } from "../ui"
import { useFormValidation } from "@/lib/useFormValidation"
import { validatePassword, validatePasswordMatch } from "@/lib/validation"
import { useDashboardLang } from "../i18n"

/* Settings — workspace identity and the account password. */

type Session = {
  user: { name: string; email: string }
  workspace: { slug: string }
  role: string
} | null

export function SettingsPage({ session }: { session: Session }) {
  const { success } = useToastActions()
  const { t, lang, errorMessage } = useDashboardLang()

  const form = useFormValidation({
    fields: {
      current: {
        initial: "",
        validate: (value) => validatePassword(value, lang),
      },
      next: {
        initial: "",
        validate: (value) => validatePassword(value, lang),
      },
      confirm: {
        initial: "",
        validate: (value, values) => validatePasswordMatch(values.next, value, lang),
      },
    },
    onSubmit: async (values) => {
      setBusy(true)
      setDone(false)
      try {
        await api.changePassword(String(values.current), String(values.next))
        success(t("settings.passwordUpdated"))
        form.reset()
        setDone(true)
      } catch (cause) {
        throw new Error(errorMessage(cause) || t("settings.passwordFailed"))
      } finally {
        setBusy(false)
      }
    },
  })

  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  const rows: [string, string][] = [
    [t("nav.workspace"), session?.workspace.slug ?? "—"],
    [t("settings.signedInAs"), session?.user.name ?? "—"],
    [t("settings.email"), session?.user.email ?? "—"],
    [t("settings.role"), session?.role ?? "member"],
  ]

  return (
    <div className="dashboard-columns">
      <section className="panel">
        <div className="panel-heading">
          <div>
            <Heading level={2}>{t("settings.workspace")}</Heading>
            <p>{t("settings.workspaceBody")}</p>
          </div>
        </div>
        <dl className="modal-body">
          {rows.map(([k, v]) => (
            <div
              key={k}
              className="flex items-baseline justify-between gap-4 border-b border-line py-3 last:border-0"
            >
              <dt className="font-mono text-[9.5px] uppercase tracking-widest text-slate-strong">
                {k}
              </dt>
              <dd className="truncate text-xs">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <Heading level={2}>{t("settings.changePassword")}</Heading>
            <p>{t("settings.changePasswordBody")}</p>
          </div>
        </div>
        <div className="modal-body">
          <form {...form.formProps} noValidate>
            <Field
              label={t("settings.currentPassword")}
              required
              error={form.error("current") ?? undefined}
            >
              <Input
                {...form.input("current")}
                type="password"
                autoComplete="current-password"
                required
              />
            </Field>
            {form.error("current") && (
              <p id={form.errorId("current")} role="alert" className="text-error mt-2">
                {form.error("current")}
              </p>
            )}
            <Field
              label={t("settings.newPassword")}
              required
              hint={t("settings.passwordHint")}
              error={form.error("next") ?? undefined}
            >
              <Input
                {...form.input("next")}
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
              />
            </Field>
            {form.error("next") && (
              <p id={form.errorId("next")} role="alert" className="text-error mt-2">
                {form.error("next")}
              </p>
            )}
            <Field
              label={t("settings.confirmPassword")}
              required
              error={form.error("confirm") ?? undefined}
            >
              <Input
                {...form.input("confirm")}
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
              />
            </Field>
            {form.error("confirm") && (
              <p id={form.errorId("confirm")} role="alert" className="text-error mt-2">
                {form.error("confirm")}
              </p>
            )}
            {form.submitError && (
              <p role="alert" className="text-error mt-4">
                {form.submitError}
              </p>
            )}
            <Button
              variant="primary"
              type="submit"
              disabled={form.isSubmitting || busy}
              aria-busy={form.isSubmitting || busy || undefined}
            >
              {busy || form.isSubmitting
                ? t("settings.updating")
                : t("settings.updatePassword")}
            </Button>
          </form>
          {done && (
            <p className="mt-4 text-ok">{t("settings.updated")}</p>
          )}
        </div>
      </section>
    </div>
  )
}
