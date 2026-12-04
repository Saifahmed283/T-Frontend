import { useMemo } from "react"

import { Textarea, Input, Select, Badge, Field, Heading } from "../ui"
import { AssetPicker } from "../components/AssetPicker"
import type { Collection, FieldDefinition } from "../content-model"
import { asLocalized, languageComplete, fieldLabel, fieldHint } from "./helpers"
import { useDashboardLang } from "../i18n"

interface ContentTabProps {
  collection: Collection
  data: Record<string, unknown>
  language: "en" | "ar"
  setField: (key: string, value: unknown) => void
  setLocalized: (key: string, lang: "en" | "ar", value: string) => void
  setDirty: () => void
  dirty: boolean
}

export function ContentTab({
  collection,
  data,
  language,
  setField,
  setLocalized,
  setDirty,
  dirty,
}: ContentTabProps) {
  const { t, pick, lang } = useDashboardLang()

  const localizedRequired = useMemo(
    () => collection.fields.filter((f) => f.localized && f.required),
    [collection.fields],
  )

  const isLanguageComplete = (locale: "en" | "ar") =>
    localizedRequired.length > 0 &&
    localizedRequired.every((f) => asLocalized(data[f.key])[locale]?.trim() ?? false)

  return (
    <div
      className="editor-fields"
      dir={language === "ar" ? "rtl" : "ltr"}
    >
      {collection.fields.map((f) => {
        if (f.localized) {
          const val = asLocalized(data[f.key])[language]

          return (
            <Field
              key={f.key}
              label={`${fieldLabel(f, lang)} · ${language.toUpperCase()}`}
              hint={fieldHint(f, lang)}
              required={f.required}
            >
              {f.type === "textarea" ? (
                <Textarea
                  rows={3}
                  value={val}
                  onChange={(e) => {
                    setLocalized(f.key, language, e.target.value)
                    setDirty()
                  }}
                  placeholder={t("editor.enterField", {
                    field: fieldLabel(f, lang).toLowerCase(),
                  })}
                />
              ) : (
                <Input
                  type={
                    f.type === "url"
                      ? "url"
                      : f.type === "date"
                      ? "date"
                      : f.type === "number"
                      ? "number"
                      : "text"
                  }
                  value={val}
                  onChange={(e) => {
                    setLocalized(f.key, language, e.target.value)
                    setDirty()
                  }}
                  placeholder={t("editor.enterField", {
                    field: fieldLabel(f, lang).toLowerCase(),
                  })}
                />
              )}
            </Field>
          )
        }

        const value = data[f.key] == null ? "" : String(data[f.key])

        return (
          <Field
            key={f.key}
            label={fieldLabel(f, lang)}
            hint={fieldHint(f, lang)}
            required={f.required}
          >
            {f.type === "image" ? (
              <AssetPicker
                value={value}
                onChange={(url) => {
                  setField(f.key, url)
                  setDirty()
                }}
              />
            ) : f.options ? (
              <Select
                value={value}
                onChange={(e) => {
                  setField(f.key, e.target.value)
                  setDirty()
                }}
              >
                <option value="">—</option>
                {f.options.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            ) : f.type === "textarea" ? (
              <Textarea
                rows={3}
                value={value}
                onChange={(e) => {
                  setField(f.key, e.target.value)
                  setDirty()
                }}
              />
            ) : (
              <Input
                type={
                  f.type === "url"
                    ? "url"
                    : f.type === "date"
                    ? "date"
                    : f.type === "number"
                    ? "number"
                    : "text"
                }
                value={value}
                onChange={(e) => {
                  setField(f.key, e.target.value)
                  setDirty()
                }}
              />
            )}
          </Field>
        )
      })}
    </div>
  )
}