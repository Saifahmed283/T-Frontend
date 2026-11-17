import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it } from "vitest"

import { DashboardLangProvider, useDashboardLang } from "./i18n"

function Probe() {
  const { lang, dir, t, setLang, pick } = useDashboardLang()
  return (
    <div>
      <span data-testid="lang">{lang}</span>
      <span data-testid="dir">{dir}</span>
      <span data-testid="term">{t("status.APPROVED")}</span>
      <span data-testid="inline">{pick("English copy", "نسخة عربية")}</span>
      <button onClick={() => setLang(lang === "en" ? "ar" : "en")}>
        Switch
      </button>
    </div>
  )
}

afterEach(() => {
  window.localStorage.removeItem("tm_dashboard_lang")
  document.documentElement.lang = ""
  document.documentElement.dir = ""
})

describe("dashboard language layer", () => {
  it("defaults to English and translates through the shared catalog", () => {
    render(
      <DashboardLangProvider>
        <Probe />
      </DashboardLangProvider>,
    )

    expect(screen.getByTestId("lang")).toHaveTextContent("en")
    expect(screen.getByTestId("dir")).toHaveTextContent("ltr")
    expect(screen.getByTestId("term")).toHaveTextContent("Approved")
    expect(screen.getByTestId("inline")).toHaveTextContent("English copy")
    expect(document.documentElement.dir).toBe("ltr")
  })

  it("switches to Arabic, mirrors the document and persists the choice", async () => {
    const user = userEvent.setup()
    render(
      <DashboardLangProvider>
        <Probe />
      </DashboardLangProvider>,
    )

    await user.click(screen.getByRole("button", { name: "Switch" }))

    expect(screen.getByTestId("lang")).toHaveTextContent("ar")
    expect(screen.getByTestId("dir")).toHaveTextContent("rtl")
    expect(screen.getByTestId("term")).toHaveTextContent("موافَق عليه")
    expect(screen.getByTestId("inline")).toHaveTextContent("نسخة عربية")
    expect(document.documentElement.dir).toBe("rtl")
    expect(document.documentElement.lang).toBe("ar")
    expect(window.localStorage.getItem("tm_dashboard_lang")).toBe("ar")
  })

  it("restores a persisted Arabic choice on mount", () => {
    window.localStorage.setItem("tm_dashboard_lang", "ar")
    render(
      <DashboardLangProvider>
        <Probe />
      </DashboardLangProvider>,
    )
    expect(screen.getByTestId("lang")).toHaveTextContent("ar")
    expect(screen.getByTestId("dir")).toHaveTextContent("rtl")
  })

  it("falls back to English outside the provider", () => {
    render(<Probe />)
    expect(screen.getByTestId("term")).toHaveTextContent("Approved")
    expect(screen.getByTestId("dir")).toHaveTextContent("ltr")
  })
})
