import { request } from "../client"
import type { ActivityFeed } from "../types"

export const activityApi = {
  activity: (params: { limit?: number; before?: string } = {}) =>
    request<ActivityFeed>("/api/v1/activity", {}, params),
}
