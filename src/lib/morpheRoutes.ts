/**
 * The Morphe experience is split into two real routes so each one can be
 * linked, bookmarked and understood on its own:
 *
 * - `/morphe` is the scrollable guide (what Morphe is, what it can do).
 * - `/morphe/chat` is the full-screen workspace.
 *
 * Keeping the paths here means the header, the gateway and the workspace all
 * agree on the same URLs instead of inventing string literals in components.
 */
export const MORPHE_GUIDE_PATH = "/morphe"
export const MORPHE_WORKSPACE_PATH = "/morphe/chat"

/** Build a workspace URL that carries a prompt into the composer. */
export function morpheChatHref(prompt?: string): string {
  const text = prompt?.trim()
  return text
    ? `${MORPHE_WORKSPACE_PATH}?prompt=${encodeURIComponent(text)}`
    : MORPHE_WORKSPACE_PATH
}
