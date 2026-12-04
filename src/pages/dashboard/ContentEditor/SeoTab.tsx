import { Input, Textarea, Select, Field, Badge } from "../ui"
import { asLocalized } from "./helpers"
import { useDashboardLang } from "../i18n"

interface SeoTabProps {
  seo: Record<string, unknown>
  slug: string
  setSeoField: (key: string, value: unknown) => void
  setSlugField: (value: string) => void
  setDirty: () => void
  language: "en" | "ar"
  dirty: boolean
}

export function SeoTab({
  seo,
  slug,
  setSeoField,
  setSlugField,
  setDirty,
  language,
  dirty,
}: SeoTabProps) {
  const { t, pick, lang } = useDashboardLang()

  return (
    <>
      <Field label={t("editor.slug")} hint={t("editor.slugHint")}>
        <Input
          value={slug}
          onChange={(e) => {
            setSlugField(e.target.value)
            setDirty()
          }}
          placeholder="stable-content-slug"
        />
      </Field>
      <Field label={`${t("editor.seoTitle")} · ${language.toUpperCase()}`}>
        <Input
          maxLength={60}
          value={String(asLocalized(seo.seoTitle)[language] || "")}
          onChange={(e) => {
            setSeoField("seoTitle", {
              ...asLocalized(seo.seoTitle),
              [language]: e.target.value,
            })
            setDirty()
          }}
        />
      </Field>
      <Field label={`${t("editor.seoDescription")} · ${language.toUpperCase()}`}>
        <Textarea
          maxLength={160}
          rows={3}
          value={String(asLocalized(seo.seoDescription)[language] || "")}
          onChange={(e) => {
            setSeoField("seoDescription", {
              ...asLocalized(seo.seoDescription),
              [language]: e.target.value,
            })
            setDirty()
          }}
        />
      </Field>
      <Field label={t("editor.canonical")}>
        <Input
          type="url"
          placeholder="https://"
          value={String(seo.canonical ?? "")}
          onChange={(e) => {
            setSeoField("canonical", e.target.value)
            setDirty()
          }}
        />
      </Field>
      <Field label={t("editor.visibility")}>
        <Select
          value={String(seo.index ?? "index")}
          onChange={(e) => {
            setSeoField("index", e.target.value)
            setDirty()
          }}
        >
          <option value="index">{t("editor.allowIndex")}</option>
          <option value="noindex">{t("editor.noindex")}</option>
        </Select>
      </Field>
    </>
  )
}