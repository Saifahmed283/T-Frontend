/**
 * Typed client for the Terramorph backend.
 *
 * The transport lives in `./client`, the shared read/write models in `./types`,
 * and each backend surface in `./endpoints/*`. The assembled `api` object keeps
 * the original single-entry-point shape so call sites do not change.
 */

import { BASE } from "./client"
import { activityApi } from "./endpoints/activity"
import { assetsApi } from "./endpoints/assets"
import { authApi } from "./endpoints/auth"
import { contentApi } from "./endpoints/content"
import { dataRequestsApi } from "./endpoints/data-requests"
import { marketingConsentApi } from "./endpoints/marketing-consent"
import { membersApi } from "./endpoints/members"
import { morpheApi } from "./endpoints/morphe"
import { publicContentApi } from "./endpoints/public-content"
import { settingsApi } from "./endpoints/settings"
import { submissionsApi } from "./endpoints/submissions"
import { termsAcceptanceApi } from "./endpoints/terms-acceptance"
import { errorApi } from "./errors"

export const api = {
  baseUrl: BASE || "(same origin)",
  ...authApi,
  ...submissionsApi,
  ...activityApi,
  ...contentApi,
  ...publicContentApi,
  ...assetsApi,
  ...settingsApi,
  ...membersApi,
  ...dataRequestsApi,
  ...marketingConsentApi,
  ...termsAcceptanceApi,
  ...morpheApi,
  ...errorApi,
}

export { ApiError } from "./client"
export * from "./types"
