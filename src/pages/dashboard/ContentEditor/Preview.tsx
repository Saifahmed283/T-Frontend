import { Heading } from "../ui"
import { asLocalized, fieldLabel } from "./helpers"
import type { Collection, FieldDefinition } from "../content-model"
import { useDashboardLang } from "../i18n"

interface PreviewProps {
  collection: Collection
  data: Record<string, unknown>
  titleValue: string
  language: "en" | "ar"
  device: "desktop" | "mobile"
}

export function Preview({
  collection,
  data,
  titleValue,
  language,
  device,
}: PreviewProps) {
  const { t, lang } = useDashboardLang()

  return (
    <div
      className={`draft-preview ${device === "mobile" ? "mobile-preview" : ""}`}
      dir={language === "ar" ? "rtl" : "ltr"}
    >
      <div className="eyebrow">
        TERRAMORPH / {collection.singular.toUpperCase()}
      </div>
      <Heading level={1}>{titleValue}</Heading>
      <div className="preview-rule" />
      {collection.fields
        .filter((f) => f.key !== "title")
        .map((f) => {
          const value = f.localized
            ? asLocalized(data[f.key])[language]
            : String(data[f.key] ?? "")

          if (!value) return null

          return (
            <section key={f.key}>
              <Heading level={3}>{fieldLabel(f, lang)}</Heading>
              {f.type === "image" ? (
                <img
                  src={value}
                  alt={String(data.photoAlt ?? "")}
                  style={{ maxWidth: "100%", maxHeight: 240 }}
                />
              ) : (
                <p>{value}</p>
              )}
            </section>
          )
        })}
      <div className="preview-note">
        {t("editor.previewNote")}
      </div>
    </div>
  )
}