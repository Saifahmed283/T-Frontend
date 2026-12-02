import { render, screen, waitFor } from "@testing-library/react"

import type { ReactNode } from "react"

import { beforeEach, describe, expect, it, vi } from "vitest"

import type { PublicContentItem, PublicContentList } from "@/lib/api"

import { clearPublicContentCache } from "@/lib/publicContent"

import { Hub } from "./Hub"

const mocks = vi.hoisted(() => ({
  publicContentList: vi.fn(),

  publicContentGet: vi.fn(),
}))

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>()

  return {
    ...actual,

    api: { ...actual.api, ...mocks },
  }
})

vi.mock("@/components/motion/fx", () => ({
  Contours: () => null,

  Magnetic: ({ children }: { children: ReactNode }) => <div>{children}</div>,

  Reveal: ({ children }: { children: ReactNode }) => <div>{children}</div>,

  SplitText: ({ text }: { text: string }) => <>{text}</>,

  Spotlight: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}))

vi.mock("@/components/ui", () => ({
  Badge: ({ children }: { children: ReactNode }) => <span>{children}</span>,

  Figure: () => null,

  LiveStatus: () => null,
}))

vi.mock("./SectionHead", () => ({ SectionHead: () => null }))

vi.mock("./RequestDialog", () => ({ RequestDialog: () => null }))

const audience: PublicContentItem = {
  kind: "audience",

  slug: "business",

  title: "Business",

  data: {
    heading: { en: "Published business headline" },

    intro: { en: "Published business introduction" },
  },

  seo: null,

  publishedAt: "2026-05-01T00:00:00.000Z",

  updatedAt: "2026-05-02T00:00:00.000Z",

  collectionId: "audiences",
}

const audienceList: PublicContentList = {
  collectionId: "audiences",

  items: [audience],

  total: 1,

  page: 1,

  pageSize: 20,
}

describe("Hub", () => {
  beforeEach(() => {
    clearPublicContentCache()

    mocks.publicContentList.mockReset()

    mocks.publicContentGet.mockReset()

    mocks.publicContentList.mockResolvedValue(audienceList)
  })

  it("uses the working audience collection endpoint to load live copy", async () => {
    render(<Hub slug="business" lang="en" />)

    await waitFor(() => {
      expect(
        screen.getByRole("heading", {
          level: 1,

          name: "Published business headline",
        }),
      ).toBeInTheDocument()
    })

    expect(mocks.publicContentList).toHaveBeenCalledWith("audiences", {
      pageSize: 20,
    })

    expect(mocks.publicContentGet).not.toHaveBeenCalled()
  })
})
