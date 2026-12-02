import { pageForPath, pageBySlug, columnMeta } from "@/content/pages"
import { hubBySlug } from "@/content/hubs"
import { canonicalPath } from "@/content/publicRoutes"
import { SECTION_PATHS } from "@/lib/routes"
import {
  localizedPage,
  columnLabelAr,
  columnMetaAr,
} from "@/content/pages.i18n"
import { localizedHub } from "@/content/hubs.i18n"
import type { Lang } from "@/pages/site/types"

/* Shared, synchronous metadata resolver. The Vike `+Head` setting is rendered
   only on the server (vike-react's client `Head` is a no-op), so the same pure
   resolver is also used by <LiveHeadMeta/> in the app tree to update the DOM
   title/OG tags after the visitor toggles to Arabic. Keeping it in one module
   guarantees SSR and the live client produce identical metadata for a path. */

export const BRAND = "TerraMorph"

export const SECTIONS: Record<string, { title: string; description: string }> = {
  "/": {
    title: "TerraMorph — Strategy, Policy & Transformation Advisory | Egypt",
    description:
      "Strategy, policy and transformation advisory for governments and institutions in Egypt and MENA, backed by dated evidence.",
  },
  "/for": {
    title: "Who we serve | TerraMorph",
    description:
      "Government ministries, development partners, businesses, NGOs and consultants — how TerraMorph works with each, and what each engagement leaves behind.",
  },
  "/evidence": {
    title: "Evidence | TerraMorph",
    description:
      "Named, dated case studies, impact reporting and client references behind every TerraMorph claim.",
  },
  "/method": {
    title: "Method | TerraMorph",
    description:
      "How TerraMorph works: local diagnosis, the assignment lifecycle, the instruments we use, and a shared glossary of practice.",
  },
  "/knowledge": {
    title: "Knowledge | TerraMorph",
    description:
      "Publications, practice notes, policy briefs, data products and the TerraMorph podcast — the practice turned into public work.",
  },
  "/learning": {
    title: "Learning | TerraMorph",
    description:
      "Courses, academies and the train-the-trainer programme that build durable local capability instead of one-off delivery.",
  },
  "/about": {
    title: "About | TerraMorph",
    description:
      "Who we are: a deliberately small core team with a bench of associates, working to a documented compliance standard.",
  },
  "/join": {
    title: "Join | TerraMorph",
    description:
      "Careers, the expert register, opportunities, internships and our newsletter — ways to work with TerraMorph.",
  },
  "/morphe": {
    title: "Morphe — your guide to TerraMorph | TerraMorph",
    description:
      "Meet Morphe, the TerraMorph intelligence: ask grounded questions, find the right service, keep the thread and get a clear next step.",
  },
  "/morphe/chat": {
    title: "Morphe workspace | TerraMorph",
    description:
      "A private workspace for questions, research and guided discovery across TerraMorph.",
  },
  "/contact": {
    title: "Contact | TerraMorph",
    description:
      "Start a conversation with TerraMorph — request a proposal, ask a question, or send a payment link to a client.",
  },
  "/legal": {
    title: "Legal & Compliance | TerraMorph",
    description:
      "TerraMorph legal policies: Privacy Policy, Terms of Service, Cookie Policy, and sub-processor list.",
  },
  "/legal/privacy-policy": {
    title: "Privacy Policy | TerraMorph",
    description:
      "How we collect, use, and protect your personal data under Egypt PDPL and international standards.",
  },
  "/legal/terms-of-service": {
    title: "Terms of Service | TerraMorph",
    description:
      "Terms governing use of our website, client portal, and advisory services.",
  },
  "/legal/cookie-policy": {
    title: "Cookie Policy | TerraMorph",
    description:
      "How we use cookies and similar technologies, and how to manage your preferences.",
  },
  "/legal/dmca-policy": {
    title: "DMCA Policy | TerraMorph",
    description:
      "How to submit a copyright notice or counter-notice to TerraMorph.",
  },
  "/legal/sub-processors": {
    title: "Sub-processors | TerraMorph",
    description:
      "The sub-processors TerraMorph uses to deliver its services, and what each one does.",
  },
  "/data-request": {
    title: "Data Subject Request | TerraMorph",
    description:
      "Exercise your data protection rights under GDPR and Egypt PDPL.",
  },
  "/unsubscribe": {
    title: "Unsubscribe | TerraMorph",
    description: "Manage your TerraMorph email subscription preferences.",
  },
  "/dashboard": {
    title: "Dashboard | TerraMorph",
    description: "The TerraMorph client portal and content workspace.",
  },
  "/dashboard/login": {
    title: "Sign in | TerraMorph",
    description: "Sign in to your TerraMorph content workspace.",
  },
  "/reset-password": {
    title: "Reset password | TerraMorph",
    description: "Choose a new password for your TerraMorph account.",
  },
}

export const SECTIONS_AR: Record<string, {
  title: string
  description: string
}> = {
  "/": {
    title: "تيرامورف — استشارات الاستراتيجية والسياسات والتحول | مصر",
    description:
      "استشارات استراتيجية وسياسات وتحول للحكومات والمؤسسات في مصر والمنطقة، مدعومة بأدلة موثّقة ومؤرخة.",
  },
  "/for": {
    title: "من نخدمه | TerraMorph",
    description:
      "الوزارات وشركاء التنمية والشركات والمنظمات غير الحكومية والمستشارون — كيف تعمل تيرامورف مع كل جهة، وما الذي يتركه كل تعاون.",
  },
  "/evidence": {
    title: "الأدلة | TerraMorph",
    description:
      "دراسات حالة موثّقة ومؤرخة، وتقارير أثر، ومراجع عملاء خلف كل ما تقوله تيرامورف.",
  },
  "/method": {
    title: "المنهج | TerraMorph",
    description:
      "كيف تعمل تيرامورف: تشخيص محلي، ودورة حياة التكليف، والأدوات التي نستخدمها، ومعجم مشترك للممارسة.",
  },
  "/knowledge": {
    title: "المعرفة | TerraMorph",
    description:
      "إصدارات وملاحظات ممارسة وموجزات سياسات ومنتجات بيانات وبودكاست تيرامورف — الممارسة تحوّل إلى عمل عام.",
  },
  "/learning": {
    title: "التعلّم | TerraMorph",
    description:
      "دورات وأكاديميات وبرنامج تدريب المدربين الذي يبني قدرات محلية مستدامة بدلاً من التسليم لمرة واحدة.",
  },
  "/about": {
    title: "من نحن | TerraMorph",
    description:
      "من نحن: فريق أساسي صغير عن قصد، مع شبكة من الزملاء، نعمل وفق معيار امتثال موثّق.",
  },
  "/join": {
    title: "انضم | TerraMorph",
    description:
      "الوظائف وسجل الخبراء والفرص والتدريب الداخلي ونشرتنا البريدية — طرق للعمل مع تيرامورف.",
  },
  "/morphe": {
    title: "مورفي — دليلك إلى تيرامورف | TerraMorph",
    description:
      "تعرّف إلى مورفي، ذكاء تيرامورف: اطرح أسئلة موثّقة، واعثر على الخدمة المناسبة، واحتفظ بخيط الحوار، واخرج بخطوة تالية واضحة.",
  },
  "/morphe/chat": {
    title: "مساحة عمل مورفي | TerraMorph",
    description: "مساحة خاصة للأسئلة والبحث والاستكشاف الموجّه عبر تيرامورف.",
  },
  "/contact": {
    title: "تواصل | TerraMorph",
    description:
      "ابدأ محادثة مع تيرامورف — اطلب عرضاً، أو اطرح سؤالاً، أو أرسل رابط دفع إلى عميل.",
  },
  "/legal": {
    title: "القانون والامتثال | TerraMorph",
    description:
      "سياسات تيرامورف القانونية: سياسة الخصوصية، وشروط الخدمة، وسياسة ملفات تعريف الارتباط، وقائمة المعالجين الفرعيين.",
  },
  "/legal/privacy-policy": {
    title: "سياسة الخصوصية | TerraMorph",
    description:
      "كيف نجمع بياناتك الشخصية ونستخدمها ونحميها بموجب قانون حماية البيانات الشخصية المصري والمعايير الدولية.",
  },
  "/legal/terms-of-service": {
    title: "شروط الخدمة | TerraMorph",
    description:
      "الشروط المنظمة لاستخدام موقعنا وبوابة العملاء والخدمات الاستشارية.",
  },
  "/legal/cookie-policy": {
    title: "سياسة ملفات تعريف الارتباط | TerraMorph",
    description:
      "كيف نستخدم ملفات تعريف الارتباط والتقنيات المشابهة، وكيف تدير تفضيلاتك.",
  },
  "/legal/dmca-policy": {
    title: "سياسة DMCA | TerraMorph",
    description: "كيفية تقديم إشعار حقوق نسخ أو إشعار مضاد إلى تيرامورف.",
  },
  "/legal/sub-processors": {
    title: "المعالجون الفرعيون | TerraMorph",
    description:
      "المعالجون الفرعيون الذين تستخدمهم تيرامورف لتقديم خدماتها، ودور كل منهم.",
  },
  "/data-request": {
    title: "طلب حقوق صاحب البيانات | TerraMorph",
    description:
      "مارس حقوقك في حماية البيانات بموجب GDPR وقانون حماية البيانات الشخصية المصري.",
  },
  "/unsubscribe": {
    title: "إلغاء الاشتراك | TerraMorph",
    description: "إدارة تفضيلات اشتراكك في رسائل تيرامورف الإلكترونية.",
  },
}

export type Resolved = {
  title: string
  description: string
  trail?: { name: string; path: string }[]
  noindex?: boolean
  localBusiness?: boolean
}

export function stripBrand(title: string): string {
  return title.replace(/\s*\|\s*TerraMorph.*$/, "").trim()
}

export function resolve(pathname: string, lang: Lang): Resolved {
  const path = pathname.replace(/\/+$/, "") || "/"
  const ar = lang === "ar"
  if (
    path === "/dashboard" ||
    path === "/reset-password" ||
    path === "/morphe/chat"
  )
    return { ...SECTIONS[path], noindex: true }

  const section = SECTIONS[path]
  if (section) {
    const localized = ar ? (SECTIONS_AR[path] ?? section) : section
    const legalParent = ar ? SECTIONS_AR["/legal"] : SECTIONS["/legal"]
    const trail =
      path === "/"
        ? undefined
        : path.startsWith("/legal/")
          ? [
              {
                name: stripBrand(legalParent.title),
                path: canonicalPath("/legal"),
              },
              { name: stripBrand(localized.title), path: canonicalPath(path) },
            ]
          : [{ name: stripBrand(localized.title), path: canonicalPath(path) }]
    return {
      ...localized,
      trail,
      localBusiness: path === "/" || path === "/contact",
    }
  }

  const slug = pageForPath(path)
  if (slug) {
    const basePage = pageBySlug[slug]
    if (basePage) {
      const page = localizedPage(basePage, lang)
      const sectionPath = SECTION_PATHS[columnMeta[page.column].section]
      const sectionTitle = ar
        ? (columnLabelAr[page.column] ?? page.column)
        : stripBrand(SECTIONS[sectionPath]?.title ?? page.column)
      return {
        title: `${page.label} | ${BRAND}`,
        description: page.meta ?? (ar ? columnMetaAr[page.column] : "") ?? "",
        trail: [
          { name: sectionTitle, path: canonicalPath(sectionPath) },
          { name: page.label, path: canonicalPath(path) },
        ],
      }
    }
  }

  if (path.startsWith("/hub/")) {
    const baseHub = hubBySlug[path.slice(5)]
    if (baseHub) {
      const hub = localizedHub(baseHub, lang)
      return {
        title: `${hub.label} | ${BRAND}`,
        description: hub.meta,
        trail: [
          {
            name: ar ? "من نخدمه" : "Who we serve",
            path: canonicalPath("/for"),
          },
          { name: hub.label, path: canonicalPath(path) },
        ],
      }
    }
  }

  return {
    title: ar ? `الصفحة غير موجودة | ${BRAND}` : `Page not found | ${BRAND}`,
    description: ar
      ? "هذه الصفحة غير موجودة في تيرامورف. ابحث عن الأدلة والمعرفة ومحاور الجمهور من هنا."
      : "This TerraMorph page does not exist. Find evidence, knowledge and audience hubs from here.",
    noindex: true,
  }
}
