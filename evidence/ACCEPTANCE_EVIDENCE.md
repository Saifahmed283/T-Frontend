# Final acceptance evidence

This file is a checklist, not evidence. Do not commit real run outputs, tokens,
or customer data here. The acceptance gate reads file paths from environment
variables and fails until every required artifact is supplied.

## Approval gate

- [ ] Staging/preview load profiles approved (target URL, VU counts, thresholds)
- [ ] Production smoke separately approved in writing
- [ ] `ACCEPTANCE_APPROVED=1` set only after both approvals exist

## Run parameters

Set `FULL_E2E_TARGET` to the staging/preview origin. It must not be
`askterramorph.com` or `www.askterramorph.com`.

Suggested Postman thresholds (override with environment variables):

| Variable | Default |
|---|---:|
| `MAX_P95_MS` | `1000` |
| `MAX_ERROR_RATE` | `1` |
| `MAX_PROD_P95_MS` | `800` |
| `MAX_PROD_ERROR_RATE` | `1` |

## Required evidence paths

| Variable | Expected content |
|---|---|
| `EVIDENCE_E2E_REPORT` | Full backend E2E Playwright report |
| `EVIDENCE_LOAD_FIXED` | Postman NDJSON summary: fixed baseline |
| `EVIDENCE_LOAD_RAMP` | Postman NDJSON summary: ramp-up to 1000+ VUs |
| `EVIDENCE_LOAD_SPIKE` | Postman NDJSON summary: spike |
| `EVIDENCE_LOAD_PEAK` | Postman NDJSON summary: peak hold |
| `EVIDENCE_LOAD_SOAK` | Postman NDJSON summary: soak |
| `EVIDENCE_PROD_SMOKE` | Postman NDJSON summary: approved low-volume production smoke |

Each Postman file must contain an NDJSON `"event":"summary"` line with
`metrics.responseTime.percentile95` and `metrics.errors.percentage`. Local
smoke files are not sufficient for `EVIDENCE_LOAD_*`; use the cloud runner and
record the runner, target and achieved traffic in the evidence log.

## Command

```bash
ACCEPTANCE_APPROVED=1 \
FULL_E2E_TARGET=https://<staging-origin> \
EVIDENCE_E2E_REPORT=/path/to/playwright-report \
EVIDENCE_LOAD_FIXED=/path/to/fixed.ndjson \
EVIDENCE_LOAD_RAMP=/path/to/ramp.ndjson \
EVIDENCE_LOAD_SPIKE=/path/to/spike.ndjson \
EVIDENCE_LOAD_PEAK=/path/to/peak.ndjson \
EVIDENCE_LOAD_SOAK=/path/to/soak.ndjson \
EVIDENCE_PROD_SMOKE=/path/to/prod-smoke.ndjson \
pnpm gate:acceptance
```
