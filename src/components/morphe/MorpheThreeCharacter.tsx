import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useState,
  type ErrorInfo,
  type ReactNode,
} from "react"

import type { MorpheCharacterState } from "./MorpheCharacter"

import { MorpheCharacter } from "./MorpheCharacter"

import "./MorpheThreeCharacter.css"

const MorpheThreeScene = lazy(() => import("./MorpheThreeScene"))

class SceneErrorBoundary extends Component<{
  children: ReactNode
  onError: (error: Error) => void
}, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, _info: ErrorInfo) {
    this.props.onError(error)
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

export function MorpheThreeCharacter({
  state,
  paused = false,
}: {
  state: MorpheCharacterState
  paused?: boolean
}) {
  const [ready, setReady] = useState(false)

  const [failed, setFailed] = useState(false)

  const [supportsWebGL, setSupportsWebGL] = useState(false)

  useEffect(() => {
    setSupportsWebGL(Boolean(window.WebGLRenderingContext))
  }, [])

  const handleReady = useCallback(() => setReady(true), [])

  const handleError = useCallback((error: Error) => {
    console.error(
      "Morphe's 3D scene is unavailable; using the static character.",

      error,
    )

    setFailed(true)
  }, [])

  if (!supportsWebGL || failed) {
    return <MorpheCharacter state={state} interactive paused={paused} />
  }

  return (
    <span
      className="morphe-three-character"
      data-ready={ready || undefined}
      data-state={state}
      aria-hidden="true"
    >
      <MorpheCharacter state={state} interactive paused={paused} />
      <SceneErrorBoundary onError={handleError}>
        <Suspense fallback={null}>
          <MorpheThreeScene
            state={state}
            paused={paused}
            onReady={handleReady}
            onError={handleError}
          />
        </Suspense>
      </SceneErrorBoundary>
    </span>
  )
}
