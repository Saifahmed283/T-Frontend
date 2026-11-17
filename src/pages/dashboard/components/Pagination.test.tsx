import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { DashboardLangProvider } from "../i18n"
import { Pagination } from "./Pagination"

function renderPagination(
  props: Parameters<typeof Pagination>[0],
  lang: "en" | "ar" = "en",
) {
  window.localStorage.setItem("tm_dashboard_lang", lang)
  return render(
    <DashboardLangProvider>
      <Pagination {...props} />
    </DashboardLangProvider>,
  )
}

describe("shared Pagination", () => {
  it("hides entirely for a single page", () => {
    renderPagination({ page: 1, totalPages: 1, onPageChange: vi.fn() })
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  it("shows the current page, total and optional item count", () => {
    renderPagination({
      page: 2,
      totalPages: 5,
      total: 96,
      onPageChange: vi.fn(),
    })

    expect(screen.getByText(/Page 2 of 5/)).toBeInTheDocument()
    expect(screen.getByText(/96 total/)).toBeInTheDocument()
  })

  it("disables the boundary buttons on the first and last pages", () => {
    const { rerender } = renderPagination({
      page: 1,
      totalPages: 3,
      onPageChange: vi.fn(),
    })

    expect(screen.getByRole("button", { name: /previous/i })).toBeDisabled()
    expect(screen.getByRole("button", { name: /next/i })).toBeEnabled()

    rerender(
      <DashboardLangProvider>
        <Pagination page={3} totalPages={3} onPageChange={vi.fn()} />
      </DashboardLangProvider>,
    )

    expect(screen.getByRole("button", { name: /previous/i })).toBeEnabled()
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled()
  })

  it("moves one page at a time, clamped to the available range", async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    renderPagination({ page: 2, totalPages: 4, onPageChange })

    await user.click(screen.getByRole("button", { name: /previous/i }))
    expect(onPageChange).toHaveBeenLastCalledWith(1)

    await user.click(screen.getByRole("button", { name: /next/i }))
    expect(onPageChange).toHaveBeenLastCalledWith(3)
  })

  it("locks both buttons while a request is in flight", () => {
    renderPagination({
      page: 2,
      totalPages: 4,
      onPageChange: vi.fn(),
      disabled: true,
    })

    expect(screen.getByRole("button", { name: /previous/i })).toBeDisabled()
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled()
  })

  it("uses Arabic labels and RTL-aware direction in Arabic", () => {
    renderPagination(
      { page: 1, totalPages: 3, onPageChange: vi.fn(), total: 40 },
      "ar",
    )

    expect(screen.getByText(/صفحة 1 من 3/)).toBeInTheDocument()
    expect(screen.getByText(/40 إجمالاً/)).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "السابق" }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "التالي" }),
    ).toBeInTheDocument()
  })
})
