import { describe, expect, it } from "vitest"

import { deriveAmbientReaction } from "./useMorpheAmbientIntelligence"

const base = {
  enabled: true,
  now: 100_000,
  sessionStartedAt: 90_000,
  lastActivityAt: 99_000,
  interactions: 0,
  currentSectionDwellMs: 1_000,
  scrollVelocity: 0,
}

describe("deriveAmbientReaction", () => {
  it("keeps behavioral inference off without analytics consent", () => {
    expect(deriveAmbientReaction({ ...base, enabled: false, interactions: 20 })).toBe("idle")
  })

  it("uses restrained reactions for clear session signals", () => {
    expect(deriveAmbientReaction({ ...base, interactions: 8 })).toBe("happy")
    expect(
      deriveAmbientReaction({
        ...base,
        lastActivityAt: 0,
      }),
    ).toBe("bored")
    expect(
      deriveAmbientReaction({
        ...base,
        scrollVelocity: 3_000,
      }),
    ).toBe("surprised")
  })
})
