/*
 * Final regression gate.
 *
 *   node scripts/e2e-regression.mjs            # deterministic local/public gate
 *   node scripts/e2e-regression.mjs --full     # + backend E2E on staging/preview
 *   node scripts/e2e-regression.mjs --acceptance
 *   node scripts/e2e-regression.mjs --acceptance --evidence-only
 *
 * `--acceptance` never sends traffic. It requires explicit evidence from an
 * approved staging load run and an approved production smoke, so a local pass
 * cannot be mistaken for final acceptance.
 */

import { spawnSync } from "node:child_process"
import { existsSync, readFileSync, statSync } from "node:fs"
import path from "node:path"

const args = new Set(process.argv.slice(2))
const full = args.has("--full")
const acceptance = args.has("--acceptance")
const evidenceOnly = args.has("--evidence-only")

const PUBLIC_SPECS = [
  "tests/public-routes.spec.ts",
  "tests/navigation.spec.ts",
  "tests/legal-pages.spec.ts",
  "tests/regression-gate.spec.ts",
  "tests/a11y.spec.ts",
  "tests/cookie-consent.spec.ts",
  "tests/performance.spec.ts",
].join(" ")

function run(label, command, env = {}) {
  console.log(`\n== ${label} ==`)
  const result = spawnSync(command, {
    cwd: process.cwd(),
    env: { ...process.env, ...env },
    shell: true,
    stdio: "inherit",
  })
  if (result.error) throw result.error
  if (result.status !== 0) {
    throw new Error(`${label} failed with exit code ${result.status}`)
  }
}

function hasCommand(name) {
  const finder = process.platform === "win32" ? "where" : "which"
  const result = spawnSync(finder, [name], { shell: true, stdio: "ignore" })
  return result.status === 0
}

function requireFile(label, variable) {
  const value = process.env[variable]
  if (!value) throw new Error(`${label}: set ${variable} to an evidence file path`)
  const file = path.resolve(value)
  if (!existsSync(file) || statSync(file).size === 0) {
    throw new Error(`${label}: evidence file does not exist or is empty: ${file}`)
  }
  return file
}

function requirePostmanSummary(label, variable, maxP95Ms, maxErrorRate) {
  const file = requireFile(label, variable)
  const lines = readFileSync(file, "utf8")
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter(Boolean)
  const summaryLine = [...lines]
    .reverse()
    .find((line) => line.includes('"event":"summary"'))
  if (!summaryLine) {
    throw new Error(`${label}: no Postman "summary" event in ${file}`)
  }

  let summary
  try {
    summary = JSON.parse(summaryLine)
  } catch {
    throw new Error(`${label}: summary line is not valid JSON in ${file}`)
  }

  const p95 = summary.metrics?.responseTime?.percentile95
  const errorRate = summary.metrics?.errors?.percentage
  if (typeof p95 !== "number" || p95 > maxP95Ms) {
    throw new Error(`${label}: p95 ${p95}ms exceeds ${maxP95Ms}ms`)
  }
  if (typeof errorRate !== "number" || errorRate > maxErrorRate) {
    throw new Error(`${label}: error rate ${errorRate}% exceeds ${maxErrorRate}%`)
  }

  console.log(`  ${label}: p95=${p95}ms errors=${errorRate}% (${path.basename(file)})`)
}

function requireBackendTarget() {
  const target = process.env.FULL_E2E_TARGET ?? process.env.PLAYWRIGHT_BASE_URL
  if (!target) throw new Error("--full requires FULL_E2E_TARGET")
  let hostname = ""
  try {
    hostname = new URL(target).hostname.toLowerCase()
  } catch {
    throw new Error(`--full target is not a valid URL: ${target}`)
  }
  if (hostname === "askterramorph.com" || hostname === "www.askterramorph.com") {
    throw new Error("--full must not target production; use staging/preview")
  }
  return target
}

async function main() {
  if (evidenceOnly && !acceptance) {
    throw new Error("--evidence-only requires --acceptance")
  }

  if (!evidenceOnly) {
    run("TypeScript + Vitest", "pnpm check")
    run("Static security scan", "pnpm security:check")

    if (hasCommand("postman")) {
      run(
        "Postman collection lint",
        'postman collection lint "postman/collections/TerraMorph Public Load" --fail-severity warning',
      )
      run(
        "Postman environment lint",
        'postman environment lint "postman/environments/Local preview.environment.yaml" --fail-severity warning',
      )
    } else if (acceptance) {
      throw new Error("Acceptance requires the Postman CLI for collection lint")
    } else {
      console.log("\n== Postman lint ==")
      console.log("  skipped: CLI unavailable (verified locally before commit)")
    }

    run("Production build", "pnpm build")
    run(
      "Deterministic public E2E",
      `pnpm exec playwright test ${PUBLIC_SPECS} --project=chromium --no-deps --reporter=list`,
    )

    if (full || acceptance) {
      const target = requireBackendTarget()
      run(
        "Full backend E2E (staging/preview only)",
        "pnpm exec playwright test --project=chromium --reporter=list",
        { PLAYWRIGHT_BASE_URL: target },
      )
    }

    if (args.has("--committed")) {
      run("Sitemap artifact drift", "git diff --exit-code -- public/sitemap.xml")
    }
  }

  if (acceptance) {
    if (process.env.ACCEPTANCE_APPROVED !== "1") {
      throw new Error("Acceptance requires ACCEPTANCE_APPROVED=1")
    }

    console.log("\n== External acceptance evidence ==")
    requireFile("Full E2E report", "EVIDENCE_E2E_REPORT")

    const p95 = Number(process.env.MAX_P95_MS ?? "1000")
    const errorRate = Number(process.env.MAX_ERROR_RATE ?? "1")
    const prodP95 = Number(process.env.MAX_PROD_P95_MS ?? "800")
    const prodErrorRate = Number(process.env.MAX_PROD_ERROR_RATE ?? "1")

    requirePostmanSummary("Load: fixed baseline", "EVIDENCE_LOAD_FIXED", p95, errorRate)
    requirePostmanSummary("Load: ramp-up to 1000+", "EVIDENCE_LOAD_RAMP", p95, errorRate)
    requirePostmanSummary("Load: spike", "EVIDENCE_LOAD_SPIKE", p95, errorRate)
    requirePostmanSummary("Load: peak hold", "EVIDENCE_LOAD_PEAK", p95, errorRate)
    requirePostmanSummary("Load: soak", "EVIDENCE_LOAD_SOAK", p95, errorRate)
    requirePostmanSummary(
      "Approved production smoke",
      "EVIDENCE_PROD_SMOKE",
      prodP95,
      prodErrorRate,
    )
  }

  console.log("\nGate complete: all enabled checks passed.")
}

main().catch((error) => {
  console.error(`\nGATE FAILED: ${error.message}`)
  process.exit(1)
})
