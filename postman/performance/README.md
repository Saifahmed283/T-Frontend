# Public load / pressure test plan

The collection in `postman/collections/TerraMorph Public Load` is read-only and
exercises the prerendered public pages plus `sitemap.xml`, `robots.txt`,
`llms.txt` and `security.txt`. It is a workload definition, not a result.

## Gate commands

- `pnpm gate` — deterministic local/public gate (CI-equivalent).
- `pnpm gate:full` — adds backend E2E; requires `FULL_E2E_TARGET` on staging/preview.
- `pnpm gate:acceptance` — requires approval plus external evidence files.
- `pnpm gate:evidence` — validates evidence paths/thresholds only.

See `evidence/ACCEPTANCE_EVIDENCE.md` for the required variables.

## Rules

- Run against **local preview or staging/preview first**. Local results are
  smoke-only and can be limited by the generator, not the site.
- Production traffic needs a separate approval and must be a low-volume smoke
  (5 VUs, 1 minute), never the 1000+ VU profiles below.
- The collection adds a `cb` query parameter on every request to reduce CDN
  cache masking. Confirm the preview CDN forwards or bypasses it as expected.
- `--pass-if` thresholds below are proposed gates. Agree them before treating a
  run as accepted. Thresholds are evaluated after the run; they do not stop
  traffic early.
- The Postman CLI is installed (`1.75.0`) but no account is signed in, so cloud
  runners are unavailable until `postman login` is completed.

## Wiring smoke (local only)

Start the built site first:

```bash
pnpm build
pnpm preview --host 127.0.0.1 --port 8443
```

Then, in a second terminal:

```bash
postman performance run "postman/collections/TerraMorph Public Load" \
  -e "postman/environments/Local preview.environment.yaml" \
  --runner local --load-profile fixed --peak-vu 5 --duration 1 \
  --pass-if "less_than(error_rate, 1)" --output ndjson
```

## Staging / preview profiles

Create a separate environment file with the staging `base_url` (no trailing
slash), then run one profile at a time. Use `--output ndjson` for CI evidence.

### Sustained baseline (fixed)

```bash
postman performance run "postman/collections/TerraMorph Public Load" \
  -e "postman/environments/Staging preview.environment.yaml" \
  --runner postman-cloud --load-profile fixed --peak-vu 100 --duration 15 \
  --pass-if "less_than(p95, 800)" --pass-if "less_than(error_rate, 1)" \
  --output ndjson
```

### Degradation curve (ramp-up to 1000+ VUs)

```bash
postman performance run "postman/collections/TerraMorph Public Load" \
  -e "postman/environments/Staging preview.environment.yaml" \
  --runner postman-cloud --load-profile ramp-up --base-vu 25 --peak-vu 1000 \
  --duration 15 --load-segments 2m,5m \
  --pass-if "less_than(p95, 1000)" --pass-if "less_than(error_rate, 1)" \
  --output ndjson
```

### Sudden surge (spike)

```bash
postman performance run "postman/collections/TerraMorph Public Load" \
  -e "postman/environments/Staging preview.environment.yaml" \
  --runner postman-cloud --load-profile spike --base-vu 50 --peak-vu 1200 \
  --duration 10 --load-segments 3m,30s,1m \
  --pass-if "less_than(p95, 1200)" --pass-if "less_than(error_rate, 2)" \
  --output ndjson
```

### Soak (fixed, long duration)

```bash
postman performance run "postman/collections/TerraMorph Public Load" \
  -e "postman/environments/Staging preview.environment.yaml" \
  --runner postman-cloud --load-profile fixed --peak-vu 400 --duration 60 \
  --pass-if "less_than(p95, 1000)" --pass-if "less_than(error_rate, 1)" \
  --output ndjson
```

### Near-maximum hold (peak)

```bash
postman performance run "postman/collections/TerraMorph Public Load" \
  -e "postman/environments/Staging preview.environment.yaml" \
  --runner postman-cloud --load-profile peak --base-vu 50 --peak-vu 1000 \
  --duration 40 --load-segments 2m,3m,30m,2m \
  --pass-if "less_than(p95, 1000)" --pass-if "less_than(error_rate, 1)" \
  --output ndjson
```

## Evidence to keep

For each accepted run, save: profile and flags, target URL, runner, achieved RPS,
avg/p95/p99 latency, error rate, and any generator saturation. A local run must
be labelled `smoke-only`; only a cloud run can support a 1000+ concurrent-user
claim.
