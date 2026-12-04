import type { ReactNode } from "react"
import "@/styles/index.css"
import { MotionRuntime } from "@/components/motion/MotionRuntime"

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <MotionRuntime>
      {children}
    </MotionRuntime>
  )
}
