import type { MorpheCharacterState } from "./MorpheCharacter"

import "./MorpheOrb.css"

type Props = {
  /** Mirrors Morphe's state so the orb can echo what the guide is doing. */
  state?: MorpheCharacterState
  /** Freezes every CSS animation. Used by the global motion toggle. */
  paused?: boolean
  className?: string
}

/**
 * Morphe's presence.
 *
 * The orb is deliberately CSS-only: layered conic/radial gradients, blend
 * modes and a pair of slow fluid fields read as liquid chrome without a WebGL
 * context. That keeps the gateway sharp on low-power devices, survives SSR,
 * and leaves a beautiful static composition when motion is reduced.
 */
export function MorpheOrb({
  state = "idle",
  paused = false,
  className = "",
}: Props) {
  return (
    <div
      className={`morphe-orb ${className}`.trim()}
      data-state={state}
      data-paused={paused || undefined}
      aria-hidden="true"
    >
      <span className="morphe-orb__halo" />
      <span className="morphe-orb__halo morphe-orb__halo--inner" />

      <span className="morphe-orb__orbit morphe-orb__orbit--a">
        <i />
      </span>
      <span className="morphe-orb__orbit morphe-orb__orbit--b">
        <i />
      </span>
      <span className="morphe-orb__orbit morphe-orb__orbit--c">
        <i />
      </span>

      <div className="morphe-orb__sphere">
        <span className="morphe-orb__base" />
        <span className="morphe-orb__fluid morphe-orb__fluid--one" />
        <span className="morphe-orb__fluid morphe-orb__fluid--two" />
        <span className="morphe-orb__iridescence" />
        <span className="morphe-orb__chrome" />
        <span className="morphe-orb__shade" />
        <span className="morphe-orb__gloss" />
        <span className="morphe-orb__rim" />
      </div>

      <span className="morphe-orb__shadow" />
    </div>
  )
}
