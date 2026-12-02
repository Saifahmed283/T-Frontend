import { useEffect, useRef } from "react"

import * as THREE from "three"

import gsap from "gsap"

import type { MorpheCharacterState } from "./MorpheCharacter"

type Props = {
  state: MorpheCharacterState

  paused?: boolean

  onReady: () => void

  onError: (error: Error) => void
}

export default function MorpheThreeScene({
  state,

  paused = false,

  onReady,

  onError,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const stateRef = useRef(state)

  const pausedRef = useRef(paused)

  const renderNowRef = useRef<() => void>(() => {})

  const syncTickerRef = useRef<() => void>(() => {})

  stateRef.current = state

  pausedRef.current = paused

  useEffect(() => {
    const canvas = canvasRef.current

    const host = canvas?.parentElement

    if (!canvas || !host) return

    let renderer: THREE.WebGLRenderer

    try {
      renderer = new THREE.WebGLRenderer({
        canvas,

        alpha: true,

        antialias: true,

        powerPreference: "low-power",
      })
    } catch (error) {
      onError(
        error instanceof Error
          ? error
          : new Error("The browser could not create a WebGL renderer."),
      )

      return
    }

    const scene = new THREE.Scene()

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50)

    camera.position.set(0, 0, 4.65)

    const character = new THREE.Group()

    scene.add(character)

    const shellMaterial = new THREE.MeshStandardMaterial({
      color: 0xf2f0e9,

      metalness: 0.46,

      roughness: 0.28,
    })

    const visorMaterial = new THREE.MeshStandardMaterial({
      color: 0x07131d,

      metalness: 0.58,

      roughness: 0.19,
    })

    const brassMaterial = new THREE.MeshStandardMaterial({
      color: 0xc4a868,

      metalness: 0.68,

      roughness: 0.26,

      emissive: 0x6d5321,

      emissiveIntensity: 0.6,
    })

    const eyeMaterial = new THREE.MeshStandardMaterial({
      color: 0xfff1cc,

      emissive: 0xf0cd7a,

      emissiveIntensity: 1.8,

      roughness: 0.24,
    })

    const auraMaterial = new THREE.MeshBasicMaterial({
      color: 0xc4a868,

      transparent: true,

      opacity: 0.19,
    })

    const body = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 32),

      shellMaterial,
    )

    body.scale.set(0.98, 1.08, 0.7)

    body.position.y = 0.08

    character.add(body)

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.93, 0.014, 8, 64),

      auraMaterial,
    )

    halo.position.set(0, 0.12, -0.3)

    character.add(halo)

    const visor = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 32),

      visorMaterial,
    )

    visor.scale.set(0.8, 0.58, 0.22)

    visor.position.set(0, 0.15, 0.62)

    character.add(visor)

    const trim = new THREE.Mesh(
      new THREE.TorusGeometry(0.69, 0.025, 10, 48),

      brassMaterial,
    )

    trim.scale.set(1.13, 0.86, 1)

    trim.position.set(0, 0.15, 0.73)

    character.add(trim)

    const eyeGeometry = new THREE.SphereGeometry(0.085, 20, 14)

    const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial)

    const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial)

    leftEye.scale.set(1.05, 0.22, 0.42)

    rightEye.scale.copy(leftEye.scale)

    leftEye.position.set(-0.27, 0.2, 0.83)

    rightEye.position.set(0.27, 0.2, 0.83)

    character.add(leftEye, rightEye)

    const voice = new THREE.Group()

    const voiceGeometry = new THREE.BoxGeometry(0.045, 0.13, 0.035)

    for (const x of [-0.11, 0, 0.11]) {
      const bar = new THREE.Mesh(voiceGeometry, brassMaterial)

      bar.position.x = x

      voice.add(bar)
    }

    voice.position.set(0, -0.17, 0.84)

    character.add(voice)

    const armGeometry = new THREE.SphereGeometry(0.34, 24, 18)

    const leftArm = new THREE.Mesh(armGeometry, shellMaterial)

    const rightArm = new THREE.Mesh(armGeometry, shellMaterial)

    leftArm.scale.set(0.62, 1.38, 0.72)

    rightArm.scale.copy(leftArm.scale)

    leftArm.position.set(-0.82, -0.03, -0.01)

    rightArm.position.set(0.82, -0.03, -0.01)

    character.add(leftArm, rightArm)

    scene.add(new THREE.HemisphereLight(0xfff7e7, 0x132b45, 1.8))

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4)

    keyLight.position.set(-2.2, 2.8, 4)

    scene.add(keyLight)

    const rimLight = new THREE.PointLight(0xc4a868, 2.4, 8)

    rimLight.position.set(2, 0.8, -1.6)

    scene.add(rimLight)

    renderer.setClearColor(0x000000, 0)

    renderer.outputColorSpace = THREE.SRGBColorSpace

    renderer.toneMapping = THREE.ACESFilmicToneMapping

    renderer.toneMappingExposure = 1.15

    const pointer = { x: 0, y: 0 }

    const targetPointer = { x: 0, y: 0 }

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)")

    let visible = false

    let contextLost = false

    let tickerRunning = false

    const draw = () => {
      if (!contextLost) renderer.render(scene, camera)
    }

    const resize = () => {
      const width = Math.max(1, host.clientWidth)

      const height = Math.max(1, host.clientHeight)

      renderer.setPixelRatio(
        Math.min(
          window.devicePixelRatio || 1,

          window.innerWidth < 768 ? 1.25 : 1.6,
        ),
      )

      renderer.setSize(width, height, false)

      camera.aspect = width / height

      camera.updateProjectionMatrix()

      draw()
    }

    const tick = (time: number) => {
      if (!visible || document.hidden || contextLost) return

      const currentState = stateRef.current

      const speaking = currentState === "speaking"

      const guiding = currentState === "guiding"

      const happy = currentState === "happy"

      const sad = currentState === "sad"

      const exhausted = currentState === "exhausted"

      const bored = currentState === "bored"

      const angry = currentState === "angry"

      const surprised = currentState === "surprised"

      const thinking = currentState === "thinking"

      const paused = currentState === "paused"

      pointer.x += (targetPointer.x - pointer.x) * 0.075

      pointer.y += (targetPointer.y - pointer.y) * 0.075

      character.rotation.y += (pointer.x * 0.22 - character.rotation.y) * 0.07

      const expressionTilt = thinking ? 0.055 : sad ? -0.07 : angry ? 0.035 : 0

      character.rotation.x +=
        (-pointer.y * 0.12 + expressionTilt - character.rotation.x) * 0.07

      const floatFrequency = exhausted || bored || paused ? 0.7 : 1.15

      const floatAmplitude = paused
        ? 0
        : exhausted || sad
          ? 0.018
          : happy
            ? 0.052
            : 0.035

      character.position.y = Math.sin(time * floatFrequency) * floatAmplitude

      const eyeHeight = surprised
        ? 0.48
        : exhausted || paused
          ? 0.1
          : sad
            ? 0.15
            : bored || angry
              ? 0.13
              : 0.22

      const leftEyeAngle = angry ? 0.18 : sad ? -0.12 : 0

      const rightEyeAngle = angry ? -0.18 : sad ? 0.12 : 0

      leftEye.scale.y += (eyeHeight - leftEye.scale.y) * 0.16

      rightEye.scale.y += (eyeHeight - rightEye.scale.y) * 0.16

      leftEye.rotation.z += (leftEyeAngle - leftEye.rotation.z) * 0.12

      rightEye.rotation.z += (rightEyeAngle - rightEye.rotation.z) * 0.12

      const eyeGlow =
        happy || currentState === "listening" ? 2.5 : sad ? 1.1 : 1.8

      eyeMaterial.emissiveIntensity +=
        (eyeGlow - eyeMaterial.emissiveIntensity) * 0.12

      const auraOpacity = happy || angry ? 0.32 : sad ? 0.12 : 0.19

      auraMaterial.opacity += (auraOpacity - auraMaterial.opacity) * 0.1

      voice.scale.y = speaking
        ? 0.55 + Math.abs(Math.sin(time * 11)) * 0.8
        : happy
          ? 0.34
          : 0.18

      const leftArmTarget = guiding
        ? 0.38
        : happy
          ? 0.12
          : sad
            ? -0.16
            : angry
              ? -0.12
              : 0

      const rightArmTarget = guiding
        ? -0.46
        : speaking
          ? Math.sin(time * 4) * 0.12
          : happy
            ? -0.12
            : angry
              ? 0.12
              : 0

      leftArm.rotation.z += (leftArmTarget - leftArm.rotation.z) * 0.09

      rightArm.rotation.z += (rightArmTarget - rightArm.rotation.z) * 0.09

      draw()
    }

    const syncTicker = () => {
      const shouldAnimate =
        !pausedRef.current &&
        !motionQuery.matches &&
        visible &&
        !document.hidden &&
        !contextLost

      if (shouldAnimate && !tickerRunning) {
        gsap.ticker.add(tick)

        tickerRunning = true
      } else if (!shouldAnimate && tickerRunning) {
        gsap.ticker.remove(tick)

        tickerRunning = false

        draw()
      }
    }

    syncTickerRef.current = syncTicker

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return

      const rect = canvas.getBoundingClientRect()

      if (!rect.width || !rect.height) return

      targetPointer.x = Math.max(
        -1,

        Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1),
      )

      targetPointer.y = Math.max(
        -1,

        Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1),
      )
    }

    const onPointerLeave = () => {
      targetPointer.x = 0

      targetPointer.y = 0
    }

    const onVisibilityChange = () => syncTicker()

    const onMotionChange = () => syncTicker()

    const onContextLost = (event: Event) => {
      event.preventDefault()

      contextLost = true

      syncTicker()

      onError(new Error("Morphe's WebGL context was lost."))
    }

    const onContextRestored = () => {
      contextLost = false

      resize()

      onReady()

      syncTicker()
    }

    canvas.addEventListener("pointermove", onPointerMove, { passive: true })

    canvas.addEventListener("pointerleave", onPointerLeave, { passive: true })

    canvas.addEventListener("webglcontextlost", onContextLost)

    canvas.addEventListener("webglcontextrestored", onContextRestored)

    document.addEventListener("visibilitychange", onVisibilityChange)

    motionQuery.addEventListener("change", onMotionChange)

    const intersectionObserver =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting

            syncTicker()
          })

    if (intersectionObserver) {
      intersectionObserver.observe(host)
    } else {
      visible = true
    }

    const resizeObserver =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize)

    if (resizeObserver) {
      resizeObserver.observe(host)
    } else {
      window.addEventListener("resize", resize)
    }

    resize()

    renderNowRef.current = draw

    onReady()

    syncTicker()

    return () => {
      renderNowRef.current = () => {}

      intersectionObserver?.disconnect()

      resizeObserver?.disconnect()

      if (!resizeObserver) window.removeEventListener("resize", resize)

      canvas.removeEventListener("pointermove", onPointerMove)

      canvas.removeEventListener("pointerleave", onPointerLeave)

      canvas.removeEventListener("webglcontextlost", onContextLost)

      canvas.removeEventListener("webglcontextrestored", onContextRestored)

      document.removeEventListener("visibilitychange", onVisibilityChange)

      motionQuery.removeEventListener("change", onMotionChange)

      if (tickerRunning) gsap.ticker.remove(tick)

      syncTickerRef.current = () => {}

      const geometries = new Set<THREE.BufferGeometry>()

      const materials = new Set<THREE.Material>()

      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return

        geometries.add(object.geometry)

        const meshMaterials = Array.isArray(object.material)
          ? object.material
          : [object.material]

        meshMaterials.forEach((material) => materials.add(material))
      })

      geometries.forEach((geometry) => geometry.dispose())

      materials.forEach((material) => material.dispose())

      renderer.dispose()
    }
  }, [onError, onReady])

  useEffect(() => {
    syncTickerRef.current()
  }, [paused])

  useEffect(() => {
    renderNowRef.current()
  }, [state])

  return (
    <canvas
      ref={canvasRef}
      className="morphe-three-character__canvas"
      aria-hidden="true"
    />
  )
}
