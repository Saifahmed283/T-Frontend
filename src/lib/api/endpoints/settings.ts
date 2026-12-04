import { request } from "../client"
import type { SiteSettingsPayload } from "../types"

export const settingsApi = {
  siteSettings: () => request<SiteSettingsPayload>("/api/v1/settings/site"),

  updateSiteSettings: (data: Record<string, unknown>) =>
    request<SiteSettingsPayload>("/api/v1/settings/site", {
      method: "PUT",
      body: JSON.stringify({ data }),
    }),
}
