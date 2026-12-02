import { describe, expect, it } from "vitest"

import {
  basePublicRoutes,
  canonicalPath,
  canonicalPaths,
  CMS_SLUGS,
  DETAIL_META,
  cmsPaths,
} from "./publicRoutes"

describe("public route manifest", () => {
  it("normalizes canonical URLs to a trailing slash", () => {
    expect(canonicalPath("/for")).toBe("/for/")
    expect(canonicalPath("/for/")).toBe("/for/")
    expect(canonicalPath("/")).toBe("/")
    expect(canonicalPath("evidence/case-studies")).toBe(
      "/evidence/case-studies/",
    )
  })

  it("keeps a deterministic manifest without fetching the API", () => {
    expect(basePublicRoutes()).toHaveLength(53)
    expect(new Set(basePublicRoutes()).size).toBe(basePublicRoutes().length)
    expect(
      canonicalPaths(basePublicRoutes()).every((path) => path.endsWith("/")),
    ).toBe(true)
  })

  it("keeps every committed CMS slug on a known section", () => {
    expect(Object.values(CMS_SLUGS).flat().length).toBe(35)
    expect(
      Object.values(CMS_SLUGS)
        .flat()
        .every((slug) => !slug.includes("/")),
    ).toBe(true)
  })

  it("has published metadata fallback for every CMS detail slug", () => {
    const paths = cmsPaths(CMS_SLUGS)
    expect(paths).toHaveLength(35)
    expect(paths.every((path) => Boolean(DETAIL_META[path]))).toBe(true)
    expect(Object.keys(DETAIL_META)).toHaveLength(35)
  })

  it("does not publish the retired soft-404 instrument slug", () => {
    expect(Object.values(CMS_SLUGS).flat()).not.toContain(
      "employer-validated-curricula",
    )
    expect(DETAIL_META["/method/employer-validated-curricula"]).toBeUndefined()
  })
})
