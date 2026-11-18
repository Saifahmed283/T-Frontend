import type { ReactNode } from "react"
import {
  Award,
  BookOpen,
  BriefcaseBusiness,
  Building,
  Clock3,
  Database,
  FileCheck2,
  FileText,
  FolderOpen,
  Globe2,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LayoutTemplate,
  MessageSquareQuote,
  Network,
  Settings2,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
  type LucideIcon,
} from "lucide-react"

import { getMessage } from "@/lib/messages"

import { collections, type FieldDefinition } from "./content-model"
import type { DashboardLang } from "./i18n"
import { Heading } from "./ui"

/* Shared vocabulary for the workspace: navigation, per-collection icons and the
   small formatting helpers every page needs. Keeping them here means the shell
   and the pages can never drift apart on labels or ordering. */

export type NavGroup = {
  title: string
  items: {
    id: string
    label: string
    icon: LucideIcon
    expandable?: boolean
  }[]
}

export const navGroups: NavGroup[] = [
  {
    title: "Workspace",
    items: [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "content", label: "Content", icon: FolderOpen, expandable: true },
      { id: "media", label: "Media library", icon: ImageIcon },
      { id: "workflow", label: "Publishing workflow", icon: Workflow },
    ],
  },
  {
    title: "Website",
    items: [
      { id: "website", label: "Website settings", icon: LayoutTemplate },
      { id: "audiences", label: "Audience hubs", icon: Users },
    ],
  },
  {
    title: "Management",
    items: [
      { id: "submissions", label: "Submissions", icon: Inbox },
      { id: "data-requests", label: "Data requests", icon: FileText },
      { id: "users", label: "Users & roles", icon: ShieldCheck },
      { id: "activity", label: "Activity log", icon: Clock3 },
      { id: "settings", label: "Settings", icon: Settings2 },
    ],
  },
]

export const pageNames: Record<string, string> = Object.fromEntries(
  navGroups.flatMap((g) => g.items.map((i) => [i.id, i.label])),
)
for (const c of collections) pageNames[c.id] = c.name

export const collectionIcons: Record<string, LucideIcon> = {
  cases: FolderOpen,
  publications: BookOpen,
  instruments: Network,
  courses: FileCheck2,
  experts: Users,
  partners: Globe2,
  vacancies: BriefcaseBusiness,
  initiatives: Sparkles,
  audiences: Users,
  team: Users,
  testimonials: MessageSquareQuote,
  awards: Award,
  clients: Building,
}

/* The API stores a record's `kind` in the singular (CASE, PUBLICATION, …).
   Collections are keyed in the plural. This map is the only correct bridge
   between the two — never derive one from the other by string surgery. */
export const collectionIdByKind: Record<string, string> = {
  CASE: "cases",
  PUBLICATION: "publications",
  INSTRUMENT: "instruments",
  COURSE: "courses",
  EXPERT: "experts",
  PARTNER: "partners",
  VACANCY: "vacancies",
  INITIATIVE: "initiatives",
  AUDIENCE: "audiences",
  TEAM: "team",
  TESTIMONIAL: "testimonials",
  AWARD: "awards",
  CLIENT: "clients",
}

/* Which languages a record actually carries, read from its localized fields.
   Used instead of printing a fixed EN/AR pair that may not be true. */
export function recordLanguages(
  item: { data: Record<string, unknown> },
  collection: { fields: { key: string; localized?: boolean }[] },
): string[] {
  const langs: string[] = []
  let en = false
  let ar = false
  for (const field of collection.fields) {
    if (!field.localized) continue
    const value = item.data[field.key]
    if (value && typeof value === "object") {
      const rec = value as Record<string, unknown>
      if (String(rec.en ?? "").trim()) en = true
      if (String(rec.ar ?? "").trim()) ar = true
    } else if (typeof value === "string" && value.trim()) {
      en = true
    }
  }
  if (en) langs.push("EN")
  if (ar) langs.push("AR")
  return langs
}

export const statusOrder = [
  "DRAFT",
  "REVIEW",
  "APPROVED",
  "SCHEDULED",
  "PUBLISHED",
  "UNPUBLISHED",
  "ARCHIVED",
] as const

export function statusTone(
  status: string,
): "neutral" | "warning" | "success" | "brand" {
  if (status === "PUBLISHED") return "success"
  if (status === "APPROVED" || status === "SCHEDULED") return "brand"
  if (status === "REVIEW" || status === "UNPUBLISHED") return "warning"
  return "neutral"
}

export function statusLabel(key: string, lang: DashboardLang = "en") {
  const catalogKey = `status.${key}`
  const translated = getMessage(catalogKey, lang)
  return translated === catalogKey
    ? key.charAt(0) + key.slice(1).toLowerCase().replace(/_/g, " ")
    : translated
}

export function timeAgo(iso: string, lang: DashboardLang = "en") {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return getMessage("time.justNow", lang)
  if (s < 3600) return getMessage("time.minutes", lang, { n: Math.floor(s / 60) })
  if (s < 86400) return getMessage("time.hours", lang, { n: Math.floor(s / 3600) })
  return getMessage("time.days", lang, { n: Math.floor(s / 86400) })
}

/* Content-model field labels are data, not UI copy, and several keys reuse the
   same English label with different meanings. Translating by the English label
   keeps that data intact while giving Arabic editors fully localized fields. */
const FIELD_LABEL_AR: Record<string, string> = {
  Title: "العنوان",
  Name: "الاسم",
  Description: "الوصف",
  Biography: "السيرة الذاتية",
  Client: "العميل",
  Sector: "القطاع",
  "Sector (Arabic)": "القطاع (بالعربية)",
  Year: "السنة",
  "Audience tag": "وسم الجمهور",
  "Audience tag (Arabic)": "وسم الجمهور (بالعربية)",
  "Who to ask": "من تسأل",
  "Verification URL": "رابط التحقق",
  Author: "المؤلف",
  "Publication date": "تاريخ النشر",
  "Content type": "نوع المحتوى",
  "Content type (Arabic)": "نوع المحتوى (بالعربية)",
  Language: "اللغة",
  "Library meta": "بيانات المكتبة",
  "Library meta (Arabic)": "بيانات المكتبة (بالعربية)",
  "Free download": "تنزيل مجاني",
  "LDIA domain": "مجال LDIA",
  Geography: "الجغرافيا",
  "External reference": "مرجع خارجي",
  License: "الترخيص",
  Tags: "الوسوم",
  "G-stage": "مرحلة G",
  Format: "الصيغة",
  "Format (Arabic)": "الصيغة (بالعربية)",
  Price: "السعر",
  "Price (Arabic)": "السعر (بالعربية)",
  "Seats left": "المقاعد المتبقية",
  Level: "المستوى",
  "Start date": "تاريخ البدء",
  "Booking link": "رابط الحجز",
  Expertise: "الخبرة",
  Country: "الدولة",
  Availability: "التوفر",
  Organisation: "الجهة",
  Sectors: "القطاعات",
  Languages: "اللغات",
  Location: "الموقع",
  "Salary band": "نطاق الراتب",
  "Contract type": "نوع العقد",
  "Application deadline": "موعد إغلاق التقديم",
  Status: "الحالة",
  Meta: "بيانات وصفية",
  Heading: "العنوان الرئيسي",
  "Short description": "وصف مختصر",
  Kicker: "العنوان التمهيدي",
  Introduction: "المقدمة",
  "Meta description": "الوصف الوصفي",
  "Call to action": "دعوة للإجراء",
  Order: "الترتيب",
  "Contact person": "شخص التواصل",
  Role: "الدور",
  Focus: "مجال التركيز",
  Photo: "الصورة",
  "Photo alt text": "النص البديل للصورة",
  Group: "المجموعة",
  Attribution: "الجهة المنسوبة إليها",
  Quote: "الاقتباس",
}

const FIELD_HINT_AR: Record<string, string> = {
  "Only share contact details with explicit consent.": "شارك بيانات التواصل فقط بموافقة صريحة.",
  "AR, EN or AR/EN.": "عربي، إنجليزي أو عربي/إنجليزي.",
  "e.g. Sep 2026 · 9 min": "مثال: سبتمبر 2026 · ٩ دقائق",
  "true or false": "صحيح أو خطأ",
  "Separate tags with commas.": "افصل الوسوم بفواصل.",
  "e.g. Three days, in person": "مثال: ثلاثة أيام، حضورياً",
  "e.g. EGP 18,000 per seat": "مثال: ١٨٬٠٠٠ جنيه لكل مقعد",
  "Choose an image from the media library.": "اختر صورة من مكتبة الوسائط.",
  "founder, team or associate": "founder أو team أو associate",
}

export function fieldLabel(field: FieldDefinition, lang: DashboardLang) {
  return lang === "ar" ? FIELD_LABEL_AR[field.label] ?? field.label : field.label
}

export function fieldHint(field: FieldDefinition, lang: DashboardLang) {
  if (!field.hint) return undefined
  return lang === "ar" ? FIELD_HINT_AR[field.hint] ?? field.hint : field.hint
}

export function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return "TM"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function IconTile({
  icon: Icon,
  small = false,
}: {
  icon: LucideIcon
  small?: boolean
}) {
  return (
    <span className={`icon-tile ${small ? "small" : ""}`}>
      <Icon size={small ? 16 : 19} strokeWidth={1.5} />
    </span>
  )
}

export function Empty({
  icon: Icon = Database,
  title,
  children,
  action,
}: {
  icon?: LucideIcon
  title: string
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon size={22} strokeWidth={1.4} />
      </span>
      <Heading level={3}>{title}</Heading>
      {/* Use a div, not a p: several callers pass <p> children, which would
          otherwise nest <p> inside <p> and break HTML/hydration. */
      }
      <div className="empty-copy">{children}</div>
      {action}
    </div>
  )
}
