// Only publish a locale route when its translated page is ready.
export const arabicPilotPaths = ["/", "/evidence", "/hub/governments"] as const

export function localePair(pathname: string) {
  const path = pathname.replace(/\/+$/, "") || "/"
  const isArabic = path === "/ar" || path.startsWith("/ar/")
  const base = isArabic ? path.slice(3) || "/" : path
  if (!arabicPilotPaths.some((candidate) => candidate === base)) return null
  return { base, ar: base === "/" ? "/ar" : `/ar${base}`, isArabic }
}

export const arabicPilotUrls = arabicPilotPaths.map((path) =>
  path === "/" ? "/ar" : `/ar${path}`,
)
