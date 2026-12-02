import { Contours } from "@/components/motion/fx"

import type { Lang } from "../types"

const houses = [
  { en: "Development", ar: "التنمية" },
  { en: "Business", ar: "الأعمال" },
  { en: "Youth", ar: "الشباب" },
]

const services = [
  { en: "Consultancy", ar: "الاستشارات" },
  { en: "Trainings", ar: "التدريبات" },
  { en: "Signals", ar: "الإشارات" },
]

export function HousesAndServices({ lang }: { lang: Lang }) {
  const ar = lang === "ar"

  return (
    <section className="relative overflow-hidden bg-navy text-ivory">
      <Contours className="absolute inset-0 h-full w-full" opacity={0.08} />
      <div className="relative mx-auto max-w-[1320px] px-5 py-20 md:px-10 md:py-24">
        <p className="eyebrow text-gold-light">
          {ar ? "كيف نُنظّم عملنا" : "How our work is organised"}
        </p>
        <h2 className="mt-5 max-w-3xl font-display text-4xl font-medium sm:text-5xl">
          {ar ? "ثلاثة بيوت. ثلاث خدمات." : "Three houses. Three services."}
        </h2>
        <p className="mt-5 max-w-2xl leading-relaxed text-ivory/70">
          {ar
            ? "نعمل عبر التنمية والأعمال والشباب، مسترشدين بالدقة والتفكير المنظومي."
            : "Our work spans development, business and youth, guided by precision and systems thinking."}
        </p>

        <div className="mt-10 grid gap-3 sm:grid-cols-3">
          {houses.map((house, index) => (
            <div
              key={house.en}
              className="border border-ivory/15 bg-navy-3/60 p-5 sm:p-7"
            >
              <span className="font-display text-sm text-gold-light">
                0{index + 1}
              </span>
              <h3 className="mt-3 font-display text-2xl">
                {ar ? house.ar : house.en}
              </h3>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-5 border-t border-ivory/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="eyebrow text-ivory/55">
              {ar ? "خدماتنا" : "Our services"}
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {services.map((service) => (
                <li
                  key={service.en}
                  className="border border-gold-light/40 px-3 py-1.5 text-sm text-gold-light"
                >
                  {ar ? service.ar : service.en}
                </li>
              ))}
            </ul>
          </div>
          <a
            href="/method/ldia"
            className="inline-flex min-h-11 items-center gap-3 self-start border-b border-gold-light/50 pb-1 text-sm text-ivory transition hover:text-gold-light sm:self-auto"
          >
            {ar ? "كيف نعمل" : "How we work"}
            <span aria-hidden className="rtl:rotate-180">→</span>
          </a>
        </div>
      </div>
    </section>
  )
}
