import "@testing-library/jest-dom/vitest"

import { cleanup } from "@testing-library/react"
import { afterEach, vi } from "vitest"

// jsdom does not implement the native dialog methods. The dashboard modal calls
// showModal() on mount and close() on unmount, so give tests the same contract.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
}

if (!HTMLDialogElement.prototype.close) {
  HTMLDialogElement.prototype.close = function () {
    this.open = false
    this.dispatchEvent(new Event("close"))
  }
}

// Recharts' ResponsiveContainer observes its parent for size changes. jsdom has
// no ResizeObserver, so give it a no-op implementation — charts simply render
// with zero dimensions in tests, which is fine for the assertions we make.
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.clearAllTimers()
})
