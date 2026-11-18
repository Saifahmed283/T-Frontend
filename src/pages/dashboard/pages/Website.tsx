import { useEffect, useState } from "react"
import { LockKeyhole } from "lucide-react"

import { api } from "@/lib/api"
import { useRealtimeEvent } from "@/lib/realtime"
import { useToastActions } from "../ui"

import { Button, Field, Heading, Input, Textarea } from "../ui"
import { useDashboardLang } from "../i18n"

/* Website settings — typed form for contact, legal, social, SEO, hero,
   announcement banner, and navigation order. */

type SocialLinks = {
  linkedin: string
  twitter: string
  youtube: string
  instagram: string
}

type Contact = {
  email: string
  phone: string
  address: string
}

type Legal = {
  companyName: string
  registrationNumber: string
  vatNumber: string
  privacyPolicyUrl: string
  termsOfServiceUrl: string
}

type Seo = {
  defaultTitle: string
  defaultDescription: string
  defaultImage: string
  twitterHandle: string
}

type Hero = {
  headline: string
  subheadline: string
  ctaText: string
  ctaUrl: string
  backgroundImage: string
}

type Announcement = {
  enabled: boolean
  message: string
  messageAr: string
  linkText: string
  linkUrl: string
  type: "info" | "warning" | "success"
}

type WhoWeAre = {
  philosophyUrl: string
  partnershipsUrl: string
  peopleUrl: string
  clientsUrl: string
}

type SiteSettings = {
  contact: Contact
  legal: Legal
  social: SocialLinks
  seo: Seo
  hero: Hero
  announcement: Announcement
  whoWeAre: WhoWeAre
  navigation: Array<{ label: string; url: string; order: number }>
}

const defaults: SiteSettings = {
  contact: { email: "", phone: "", address: "" },
  legal: { companyName: "", registrationNumber: "", vatNumber: "", privacyPolicyUrl: "", termsOfServiceUrl: "" },
  social: { linkedin: "", twitter: "", youtube: "", instagram: "" },
  seo: { defaultTitle: "", defaultDescription: "", defaultImage: "", twitterHandle: "" },
  hero: { headline: "", subheadline: "", ctaText: "", ctaUrl: "", backgroundImage: "" },
  announcement: { enabled: false, message: "", messageAr: "", linkText: "", linkUrl: "", type: "info" },
  whoWeAre: {
    philosophyUrl: "",
    partnershipsUrl: "",
    peopleUrl: "",
    clientsUrl: "",
  },
  navigation: [],
}

export function WebsitePage({ canEdit }: { canEdit: boolean }) {
  const { t, lang, errorMessage } = useDashboardLang()
  const [settings, setSettings] = useState<SiteSettings>(defaults)
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [dirty, setDirty] = useState(false)

  const { success, error: toastError } = useToastActions()

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.siteSettings()
      const data = res.data as SiteSettings
      setSettings({
        ...defaults,
        ...data,
        whoWeAre: { ...defaults.whoWeAre, ...(data.whoWeAre ?? {}) },
      })
      setUpdatedAt(res.updatedAt)
      setDirty(false)
    } catch (ex) {
      toastError(errorMessage(ex))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Site settings saved elsewhere refresh this form, but never over the top of
  // values the current user has typed and not yet saved.
  useRealtimeEvent(
    ["settings"],
    () => {
      if (dirty || busy) return
      void load()
    },
    250,
  )

  const updateField = <K extends keyof SiteSettings>(section: K, field: string, value: string) => {
    setDirty(true)
    setSettings((prev) => ({
      ...prev,
      [section]: { ...prev[section], [field]: value },
    }))
  }

  const updateAnnouncement = (field: keyof Announcement, value: string | boolean) => {
    setDirty(true)
    setSettings((prev) => ({
      ...prev,
      announcement: { ...prev.announcement, [field]: value },
    }))
  }

  const save = async () => {
    setBusy(true)
    try {
      const res = await api.updateSiteSettings(settings)
      setSettings(res.data as SiteSettings)
      setUpdatedAt(res.updatedAt)
      setDirty(false)
      success(t("website.saved"))
    } catch (e) {
      toastError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const renderSection = (title: string, children: React.ReactNode) => (
    <div className="settings-section">
      <h4 className="settings-section-title">{title}</h4>
      <div className="settings-section-fields">{children}</div>
    </div>
  )

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <Heading level={2}>{t("website.title")}</Heading>
          <p>{t("website.subtitle")}</p>
        </div>
        <Button
          variant="primary"
          disabled={busy || !canEdit}
          onClick={() => void save()}
        >
          {busy ? t("website.saving") : t("website.save")}
        </Button>
      </div>

      {!canEdit && (
        <p className="panel-foot">
          <LockKeyhole size={12} />
          {t("website.readOnly")}
        </p>
      )}

      {loading ? (
        <div className="m-4 h-80 animate-pulse rounded-lg border border-line bg-ivory-2" />
      ) : (
        <div className="p-4 space-y-6">
          <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-2 px-5 py-2.5">
            <span className="font-mono text-[10px] uppercase tracking-widest text-slate-strong">
              settings.json
            </span>
            {updatedAt && (
              <span className="font-mono text-[10px] text-slate-strong">
                {t("website.updated", {
                  date: new Date(updatedAt).toLocaleString(
                    lang === "ar" ? "ar-EG" : "en-GB",
                  ),
                })}
              </span>
            )}
          </div>

          {renderSection(t("website.section.announcement"), (
            <>
              <Field label={t("website.enabled")}>
                <input
                  type="checkbox"
                  checked={settings.announcement.enabled}
                  onChange={(e) => updateAnnouncement("enabled", e.target.checked)}
                  disabled={!canEdit}
                />
              </Field>
              <Field label={t("website.messageEn")}>
                <Input
                  value={settings.announcement.message}
                  onChange={(e) => updateAnnouncement("message", e.target.value)}
                  disabled={!canEdit}
                  placeholder={t("website.messageEnPlaceholder")}
                />
              </Field>
              <Field label={t("website.messageAr")}>
                <Input
                  value={settings.announcement.messageAr}
                  onChange={(e) => updateAnnouncement("messageAr", e.target.value)}
                  disabled={!canEdit}
                  placeholder={t("website.messageArPlaceholder")}
                  dir="rtl"
                  lang="ar"
                />
              </Field>
              <Field label={t("website.linkText")}>
                <Input
                  value={settings.announcement.linkText}
                  onChange={(e) => updateAnnouncement("linkText", e.target.value)}
                  disabled={!canEdit}
                  placeholder={t("website.linkTextPlaceholder")}
                />
              </Field>
              <Field label={t("website.linkUrl")}>
                <Input
                  type="url"
                  value={settings.announcement.linkUrl}
                  onChange={(e) => updateAnnouncement("linkUrl", e.target.value)}
                  disabled={!canEdit}
                  placeholder="https://example.com"
                />
              </Field>
              <Field label={t("website.type")}>
                <select
                  value={settings.announcement.type}
                  onChange={(e) => updateAnnouncement("type", e.target.value as Announcement["type"])}
                  disabled={!canEdit}
                >
                  <option value="info">{t("website.type.info")}</option>
                  <option value="warning">{t("website.type.warning")}</option>
                  <option value="success">{t("website.type.success")}</option>
                </select>
              </Field>
            </>
          ))}

          {renderSection(t("website.section.contact"), (
            <>
              <Field label={t("website.email")}>
                <Input
                  type="email"
                  value={settings.contact.email}
                  onChange={(e) => updateField("contact", "email", e.target.value)}
                  disabled={!canEdit}
                  placeholder="hello@askterramorph.com"
                />
              </Field>
              <Field label={t("website.phone")}>
                <Input
                  value={settings.contact.phone}
                  onChange={(e) => updateField("contact", "phone", e.target.value)}
                  disabled={!canEdit}
                  placeholder="+20 2 1234 5678"
                />
              </Field>
              <Field label={t("website.address")}>
                <Input
                  value={settings.contact.address}
                  onChange={(e) => updateField("contact", "address", e.target.value)}
                  disabled={!canEdit}
                  placeholder="Cairo, Egypt"
                />
              </Field>
            </>
          ))}

          {renderSection(t("website.section.legal"), (
            <>
              <Field label={t("website.companyName")}>
                <Input
                  value={settings.legal.companyName}
                  onChange={(e) => updateField("legal", "companyName", e.target.value)}
                  disabled={!canEdit}
                  placeholder="TerraMorph Advisory LLC"
                />
              </Field>
              <Field label={t("website.registrationNumber")}>
                <Input
                  value={settings.legal.registrationNumber}
                  onChange={(e) => updateField("legal", "registrationNumber", e.target.value)}
                  disabled={!canEdit}
                />
              </Field>
              <Field label={t("website.vatNumber")}>
                <Input
                  value={settings.legal.vatNumber}
                  onChange={(e) => updateField("legal", "vatNumber", e.target.value)}
                  disabled={!canEdit}
                />
              </Field>
              <Field label={t("website.privacyUrl")}>
                <Input
                  type="url"
                  value={settings.legal.privacyPolicyUrl}
                  onChange={(e) => updateField("legal", "privacyPolicyUrl", e.target.value)}
                  disabled={!canEdit}
                  placeholder="https://askterramorph.com/privacy"
                />
              </Field>
              <Field label={t("website.termsUrl")}>
                <Input
                  type="url"
                  value={settings.legal.termsOfServiceUrl}
                  onChange={(e) => updateField("legal", "termsOfServiceUrl", e.target.value)}
                  disabled={!canEdit}
                  placeholder="https://askterramorph.com/terms"
                />
              </Field>
            </>
          ))}

          {renderSection(t("website.section.social"), (
            <>
              <Field label={t("website.linkedin")}>
                <Input
                  type="url"
                  value={settings.social.linkedin}
                  onChange={(e) => updateField("social", "linkedin", e.target.value)}
                  disabled={!canEdit}
                  placeholder="https://linkedin.com/company/terramorph"
                />
              </Field>
              <Field label={t("website.twitter")}>
                <Input
                  type="url"
                  value={settings.social.twitter}
                  onChange={(e) => updateField("social", "twitter", e.target.value)}
                  disabled={!canEdit}
                  placeholder="https://x.com/terramorph"
                />
              </Field>
              <Field label={t("website.youtube")}>
                <Input
                  type="url"
                  value={settings.social.youtube}
                  onChange={(e) => updateField("social", "youtube", e.target.value)}
                  disabled={!canEdit}
                  placeholder="https://youtube.com/@terramorph"
                />
              </Field>
              <Field label={t("website.instagram")}>
                <Input
                  type="url"
                  value={settings.social.instagram}
                  onChange={(e) => updateField("social", "instagram", e.target.value)}
                  disabled={!canEdit}
                  placeholder="https://instagram.com/terramorph"
                />
              </Field>
            </>
          ))}

          {renderSection(t("website.section.seo"), (
            <>
              <Field label={t("website.defaultTitle")}>
                <Input
                  value={settings.seo.defaultTitle}
                  onChange={(e) => updateField("seo", "defaultTitle", e.target.value)}
                  disabled={!canEdit}
                  placeholder="TerraMorph — Leverage for Good"
                />
              </Field>
              <Field label={t("website.defaultDescription")}>
                <Textarea
                  value={settings.seo.defaultDescription}
                  onChange={(e) => updateField("seo", "defaultDescription", e.target.value)}
                  disabled={!canEdit}
                  rows={3}
                  placeholder={t("website.defaultDescriptionPlaceholder")}
                />
              </Field>
              <Field label={t("website.defaultImage")}>
                <Input
                  type="url"
                  value={settings.seo.defaultImage}
                  onChange={(e) => updateField("seo", "defaultImage", e.target.value)}
                  disabled={!canEdit}
                  placeholder="https://askterramorph.com/og-image.png"
                />
              </Field>
              <Field label={t("website.twitterHandle")}>
                <Input
                  value={settings.seo.twitterHandle}
                  onChange={(e) => updateField("seo", "twitterHandle", e.target.value)}
                  disabled={!canEdit}
                  placeholder="@terramorph"
                />
              </Field>
            </>
          ))}

          {renderSection(t("website.section.hero"), (
            <>
              <Field label={t("website.headline")}>
                <Input
                  value={settings.hero.headline}
                  onChange={(e) => updateField("hero", "headline", e.target.value)}
                  disabled={!canEdit}
                  placeholder={t("website.headlinePlaceholder")}
                />
              </Field>
              <Field label={t("website.subheadline")}>
                <Input
                  value={settings.hero.subheadline}
                  onChange={(e) => updateField("hero", "subheadline", e.target.value)}
                  disabled={!canEdit}
                  placeholder={t("website.subheadlinePlaceholder")}
                />
              </Field>
              <Field label={t("website.ctaText")}>
                <Input
                  value={settings.hero.ctaText}
                  onChange={(e) => updateField("hero", "ctaText", e.target.value)}
                  disabled={!canEdit}
                  placeholder={t("website.ctaTextPlaceholder")}
                />
              </Field>
              <Field label={t("website.ctaUrl")}>
                <Input
                  type="url"
                  value={settings.hero.ctaUrl}
                  onChange={(e) => updateField("hero", "ctaUrl", e.target.value)}
                  disabled={!canEdit}
                  placeholder="/evidence"
                />
              </Field>
              <Field label={t("website.backgroundImage")}>
                <Input
                  type="url"
                  value={settings.hero.backgroundImage}
                  onChange={(e) => updateField("hero", "backgroundImage", e.target.value)}
                  disabled={!canEdit}
                  placeholder="https://askterramorph.com/hero-bg.jpg"
                />
              </Field>
            </>
          ))}

          {renderSection(t("website.section.about"), (
            <>
              <Field label={t("website.pillarPhilosophy")}>
                <Input
                  type="text"
                  value={settings.whoWeAre.philosophyUrl}
                  onChange={(e) => updateField("whoWeAre", "philosophyUrl", e.target.value)}
                  disabled={!canEdit}
                  placeholder="/about/why-small"
                />
              </Field>
              <Field label={t("website.pillarPartnerships")}>
                <Input
                  type="text"
                  value={settings.whoWeAre.partnershipsUrl}
                  onChange={(e) => updateField("whoWeAre", "partnershipsUrl", e.target.value)}
                  disabled={!canEdit}
                  placeholder="/about/associates"
                />
              </Field>
              <Field label={t("website.pillarPeople")}>
                <Input
                  type="text"
                  value={settings.whoWeAre.peopleUrl}
                  onChange={(e) => updateField("whoWeAre", "peopleUrl", e.target.value)}
                  disabled={!canEdit}
                  placeholder="/about/team"
                />
              </Field>
              <Field label={t("website.pillarClients")}>
                <Input
                  type="text"
                  value={settings.whoWeAre.clientsUrl}
                  onChange={(e) => updateField("whoWeAre", "clientsUrl", e.target.value)}
                  disabled={!canEdit}
                  placeholder="/evidence/clients-references"
                />
              </Field>
            </>
          ))}

          {renderSection(t("website.section.nav"), (
            <p className="text-xs text-slate-strong">{t("website.navBody")}</p>
          ))}
        </div>
      )}
    </section>
  )
}
