import { useMemo } from "react"

import { RealtimeProvider, type RealtimeIdentity } from "@/lib/realtime"
import { DashboardThemeProvider } from "./theme"
import { DashboardLangProvider } from "./i18n"
import { useWorkspace } from "./hooks/useWorkspace"
import { WorkspaceShell } from "./Workspace/WorkspaceShell"

export default function Workspace({
  ws,
}: {
  ws: ReturnType<typeof useWorkspace>
}) {
  const session = ws.data?.session
  const identity = useMemo<RealtimeIdentity | null>(
    () =>
      session
        ? {
            workspaceId: session.workspace.id,
            workspaceSlug: session.workspace.slug,
            userId: session.user.id,
          }
        : null,
    [session],
  )

  return (
    <RealtimeProvider identity={identity}>
      <DashboardThemeProvider>
        <DashboardLangProvider>
          <WorkspaceShell ws={ws} />
        </DashboardLangProvider>
      </DashboardThemeProvider>
    </RealtimeProvider>
  )
}