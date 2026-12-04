// Arabic route entries import this before rendering on the server and client.
// Other routes keep loading translations on demand.
import { HUBS_AR } from "./hubs.ar"
import { PAGES_AR } from "./pages.ar"
import { registerHubsAr } from "./hubs.i18n"
import { registerPagesAr } from "./pages.i18n"

registerHubsAr(HUBS_AR)
registerPagesAr(PAGES_AR)
