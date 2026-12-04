import { memo, useCallback } from "react"

import type { Collection } from "../content-model"
import type { ContentCounts, SessionInfo } from "@/lib/api"
import { OverviewPage } from "../pages/Overview"
import { ContentPage } from "../pages/Content"
import { CollectionPage } from "../pages/Collection"
import { WorkflowPage } from "../pages/Workflow"
import { MediaPage } from "../pages/Media"
import { WebsitePage } from "../pages/Website"
import { SubmissionsPage } from "../pages/Submissions"
import { DataRequestsPage } from "../pages/DataRequests"
import { UsersPage } from "../pages/Users"
import { ActivityPage } from "../pages/Activity"
import { SettingsPage } from "../pages/Settings"
import { useDashboardLang } from "../i18n"

/* Memoised pages keep a shell-level change from re-rendering a table of records
   that did not change. */
const MemoOverview = memo(OverviewPage)
const MemoContent = memo(ContentPage)
const MemoCollection = memo(CollectionPage)
const MemoWorkflow = memo(WorkflowPage)
const MemoMedia = memo(MediaPage)
const MemoWebsite = memo(WebsitePage)
const MemoSubmissions = memo(SubmissionsPage)
const MemoDataRequests = memo(DataRequestsPage)
const MemoUsers = memo(UsersPage)
const MemoActivity = memo(ActivityPage)
const MemoSettings = memo(SettingsPage)

interface WorkflowItem {
  id: string
  kind: string
}

interface WorkspaceRouterProps {
  page: string
  collections: Collection[]
  visibleCollections: Collection[]
  counts: ContentCounts | null
  query: string
  setQuery: (q: string) => void
  group: string
  setGroup: (g: string) => void
  sort: string
  setSort: (s: string) => void
  onNavigate: (id: string) => void
  openCollectionItem: (itemId: string) => void
  createCollectionItem: () => void
  openWorkflowItem: (item: WorkflowItem) => void
  data: {
    workflowBoard: any
    isApprover?: boolean
    isAdmin?: boolean
    session?: SessionInfo
  } | null
  collectionRefreshKey: number
  t: (key: string, params?: Record<string, string | number>) => string
}

export function WorkspaceRouter({
  page,
  collections,
  visibleCollections,
  counts,
  query,
  setQuery,
  group,
  setGroup,
  sort,
  setSort,
  onNavigate,
  openCollectionItem,
  createCollectionItem,
  openWorkflowItem,
  data,
  collectionRefreshKey,
  t,
}: WorkspaceRouterProps) {
  const currentCollection = collections.find((c) => c.id === page)
  const isCollectionPage = Boolean(currentCollection) && page !== "content"

  if (page === "overview") {
    return (
      <MemoOverview
        counts={counts}
        board={data?.workflowBoard ?? null}
        onNavigate={onNavigate}
      />
    )
  }

  if (page === "content") {
    return (
      <MemoContent
        collections={visibleCollections}
        counts={counts}
        query={query}
        setQuery={setQuery}
        group={group}
        setGroup={setGroup}
        sort={sort}
        setSort={setSort}
        onNavigate={onNavigate}
      />
    )
  }

  if (isCollectionPage && currentCollection) {
    return (
      <MemoCollection
        key={currentCollection.id}
        collection={currentCollection}
        counts={counts}
        onOpenItem={openCollectionItem}
        onCreate={createCollectionItem}
        refreshKey={collectionRefreshKey}
      />
    )
  }

  if (page === "workflow") {
    return (
      <MemoWorkflow
        board={data?.workflowBoard ?? null}
        onOpenItem={openWorkflowItem}
        isApprover={data?.isApprover ?? false}
        onChanged={() => {}}
      />
    )
  }

  if (page === "media") {
    return <MemoMedia canEdit={data?.isAdmin ?? false} />
  }

  if (page === "website") {
    return (
      <MemoWebsite
        canEdit={
          (data?.isAdmin ?? false) || (data?.session?.role === "lead")
        }
      />
    )
  }

  if (page === "submissions") {
    return <MemoSubmissions isAdmin={data?.isAdmin ?? false} />
  }

  if (page === "data-requests") {
    return <MemoDataRequests canEdit={data?.isAdmin ?? false} />
  }

  if (page === "users") {
    return <MemoUsers canEdit={data?.isAdmin ?? false} />
  }

  if (page === "activity") {
    return <MemoActivity />
  }

  return <MemoSettings session={data?.session ?? null} />
}