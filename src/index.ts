/**
 * Production server for the prerendered site.
 *
 * `vike build` renders every route to static HTML under `dist/client`
 * (`prerender: true` in `pages/+config.ts`), so production serving is a static
 * file server with clean-URL fallbacks, a real 404 status, and the same cache
 * and security headers `public/.htaccess` set on the previous host. It runs
 * under Bun on Prisma Compute and binds the port the app's Composer service
 * declaration reserves — never a value from the environment.
 */
import service from "../service.mjs"

// The reserved port arrives through the service declaration, not the environment.
const port = service.port()

// The deploy ships this server and the prerendered tree in one bundle: the
// build puts this file at `dist/server/` beside `dist/client/`, so the tree
// is always the sibling of this file's directory.
const clientRoot = new URL("../client/", import.meta.url)

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN",
}

/** Mirrors public/.htaccess: only content-hashed assets are immutable, fonts
    are long-but-replaceable, prerendered HTML revalidates every visit. */
function cacheControlFor(path: string): string | undefined {
  if (/\.(?:css|js|mjs|svg|png|webp|avif)$/.test(path)) return "public, max-age=31536000, immutable"
  if (/\.woff2?$/.test(path)) return "public, max-age=2592000"
  if (/\.html?$/.test(path)) return "no-cache"
  return undefined
}

function responseFor(file: Bun.BunFile, candidate: string, status: number, method: string): Response {
  const headers: Record<string, string> = { ...SECURITY_HEADERS }
  // Set explicitly so HEAD responses (null body) carry the type as well.
  if (file.type) headers["Content-Type"] = file.type
  const cache = cacheControlFor(candidate)
  if (cache) headers["Cache-Control"] = cache
  // Bun drops the body of HEAD responses itself; passing null keeps it explicit.
  return new Response(method === "HEAD" ? null : file, { status, headers })
}

/** Routes a request to a file in the prerendered tree, or the 404 page. */
async function handle(request: Request): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed", {
      status: 405,
      headers: { ...SECURITY_HEADERS, Allow: "GET, HEAD" },
    })
  }

  let pathname: string
  try {
    pathname = decodeURIComponent(new URL(request.url).pathname)
  } catch {
    return notFound(request.method)
  }

  // The tree is app-built, but stay Apache-like: never serve dotfiles.
  const base = pathname.split("/").pop() ?? ""
  if (base.startsWith(".")) return notFound(request.method)
  if (pathname.includes("\0") || pathname.split("/").includes("..")) {
    return notFound(request.method)
  }

  // Clean URLs: `/about` and `/about/` both serve the prerendered
  // `about/index.html`; real files such as `/assets/*.js` serve themselves.
  const relative = pathname.replace(/^\/+/, "").replace(/\/+$/, "")
  const candidates =
    relative === "" ? ["index.html"] : [relative, `${relative}/index.html`, `${relative}.html`]

  for (const candidate of candidates) {
    const file = Bun.file(new URL(candidate, clientRoot))
    if (await file.exists()) return responseFor(file, candidate, 200, request.method)
  }

  return notFound(request.method)
}

/** Real 404 status with the prerendered error page, not a soft 404. */
async function notFound(method: string): Promise<Response> {
  const file = Bun.file(new URL("404.html", clientRoot))
  if (await file.exists()) return responseFor(file, "404.html", 404, method)
  return new Response("Not found", { status: 404, headers: SECURITY_HEADERS })
}

const server = Bun.serve({
  // Compute routes external HTTP to the VM: a loopback-only listener is unreachable.
  hostname: "0.0.0.0",
  port,
  fetch: (request) => handle(request),
  error: () =>
    new Response("Internal server error", { status: 500, headers: SECURITY_HEADERS }),
})

console.log(`terramorph-frontend: serving dist/client on http://0.0.0.0:${server.port}`)
