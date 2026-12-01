# TerraMorph 2.0 — Full Rebuild and Website-Wide 3D Companion Plan

## 1. Objective

Rebuild TerraMorph as one bilingual digital ecosystem with two first-class experiences:

1. **TerraMorph Explore** — the complete institutional/editorial website.
2. **Morphe** — a grounded AI discovery and workflow assistant.

The same original, fully rigged 3D Morphe character accompanies visitors across the whole website. It reacts to page context, scrolling, navigation, conversation state, and speech without obscuring content or becoming required to complete any task.

The implementation spans two repositories:

- **Frontend:** `Saifahmed283/T-Frontend` — current Vike/Vite/React application.
- **Backend:** `Saifahmed283/T-Backend` — Fastify/TypeScript/Prisma/PostgreSQL API. The URL initially supplied as `T-Baclend` was a typo; the connected GitHub account exposes `T-Backend`, which matches the frontend API.

The attached TerraMorph master brief is the baseline product specification, with these explicit overrides:

- Replace the brief’s abstract column-to-globe-only Morphe with an original, friendly, sophisticated, fully rigged robot.
- Allow Three.js on Explore after first paint because Morphe is website-wide, while keeping it out of the critical rendering path.
- Implement the real existing backend rather than a local mock-only adapter.
- Add automatic knowledge ingestion and private persistent visitor memory.

## 2. Decisions and Non-Negotiables

### Confirmed decisions

- Full TerraMorph 2.0 rebuild, not a character-only patch.
- Character is a custom production GLB/glTF model created in a dedicated Blender workstream.
- A temporary proxy character enables frontend integration before final asset approval.
- Morphe may roam across the full website, using controlled anchors and collision avoidance.
- GSAP replaces Framer Motion; do not ship two animation runtimes.
- Three.js renders the character and Morphe scenes.
- GSAP ScrollTrigger handles scroll choreography.
- Lenis provides smooth scrolling where motion is allowed.
- Existing Fastify backend remains the backend; do not add Payload or migrate Vike to Next.js.
- PostgreSQL/Neon plus pgvector stores the knowledge index.
- Neon AI Gateway provides the LLM and embedding boundary.
- Azure Document Intelligence provides OCR, document layout, and table extraction.
- Azure Speech provides bilingual neural speech and viseme timelines for synchronized facial animation.
- Redis + BullMQ replaces the in-process queue for durable ingestion work.
- Visitor accounts use emailed magic links, separate from staff/admin identities.
- Long-term visitor memory is opt-in with a 90-day default retention period.
- Anonymous users receive session-only memory.
- First-release sources are TerraMorph CMS records, media-library assets, and an approved same-domain sitemap allowlist.
- Every implementation phase is tested before any commit. A failed test blocks that phase’s commit.

### Brand and product constraints

- Do not animate, distort, relight, or rebuild the TerraMorph logo. The character is a separate product identity.
- Preserve the Ivory/Navy/Brass institutional language and “document company, not technology company” tone.
- Do not invent clients, figures, testimonials, prices, certifications, legal details, or Arabic copy.
- AI must cite approved sources, distinguish fact/inference/recommendation, expose conflicts, and abstain when unsupported.
- Explore and all workflows remain usable without WebGL, smooth scrolling, voice, or AI.
- No private CMS/admin content may enter the public knowledge index.
- Global organization knowledge and individual user memory are separate stores with separate authorization paths.

## 3. Current-State Findings

### Frontend

- Vike/Vite/React 19 app with static prerendering.
- Morphe is a lazy-loaded dialog widget backed by `/api/v1/morphe/chat`.
- Current `AvatarOrb` is a 2D inline SVG robot with CSS state animation.
- `MorpheWidget` and `MorpheIntro` use Framer Motion.
- The rest of the site uses a custom IntersectionObserver/rAF motion layer.
- There is no Three.js, GSAP, ScrollTrigger, or Lenis dependency.
- Existing tests cover consent-gated lazy loading, reduced motion, navigation, RTL, and homepage bundle isolation, but not WebGL lifecycle, roaming collision, visemes, or Lenis integration.

### Backend

- Fastify 5, TypeScript, Prisma 7, PostgreSQL, workspace tenancy, cookie sessions, CMS workflow, S3-compatible assets, scheduled publishing, realtime feeds, email, and data-request routes already exist.
- Morphe is currently a deterministic keyword/neural intent classifier plus static knowledge-base/state-machine responses.
- Morphe sessions are in-memory, capped at 1,000, and expire after 30 minutes.
- There is no LLM-grounded RAG, pgvector schema, ingestion pipeline, durable conversation store, visitor identity, user memory, OCR, source versioning, or durable worker queue.
- The current in-process job queue explicitly states that crash-surviving jobs require BullMQ/SQS.
- Existing staff `User` and `Session` models must not be reused for public visitors.

## 4. Product Architecture

### Experience model

- `/` provides a skippable brand introduction and equal-weight choice between Morphe and Explore.
- `/en/*` and `/ar/*` are language-first routes.
- Deep links bypass the selector.
- A mode switch preserves equivalent context where available.
- Morphe’s full workspace provides conversation, sources, contextual actions, privacy/memory controls, and the largest character stage.
- Explore remains editorial and restrained. The companion appears only at page-defined safe anchors or in a compact dock.

### Shared frontend state

Create app-level providers:

- `LocaleProvider` — `lang`, `dir`, route-aware locale switching.
- `MotionPreferenceProvider` — OS reduced-motion, explicit Pause Motion, Hide Morphe, quality tier, persistence guarded by `try/catch`.
- `SmoothScrollProvider` — one Lenis instance, integrated with GSAP ticker and route changes.
- `MorphePresenceProvider` — persistent character state, current page context, anchor registry, visibility, current animation state, speech/viseme state, and conversation identity.
- `AuthProvider` — staff dashboard session and visitor magic-link identity as distinct principals.

### Character presence and safe movement

- Use one fixed, transparent Three.js canvas layered below dialogs and above decorative backgrounds.
- Canvas is `aria-hidden="true"` and `pointer-events:none`.
- All interactive actions use semantic DOM controls adjacent to the current character anchor.
- Page templates register named anchors such as `hero-intro`, `evidence-method`, `course-status`, and `footer-dock`.
- A deterministic placement controller chooses only registered anchors; it does not free-fly over arbitrary coordinates.
- Before moving, calculate candidate screen rectangles against:
  - focusable controls,
  - headings and body text blocks,
  - open dialogs/drawers,
  - cookie banner,
  - sticky navigation,
  - viewport safe areas.
- If no safe anchor exists, Morphe returns to the compact dock.
- Movement is context-triggered, rate-limited, interruptible, and never steals focus.
- Route transitions retain logical state. If Vike remounts the canvas, restore pose/state from an in-memory/session snapshot without replaying the greeting.

## 5. Character Research and Blender Asset Workstream

### Research deliverable

Before concept approval, produce a benchmark matrix of 12–15 world-class examples spanning:

- premium 3D web characters,
- interactive assistants,
- non-childish mascots,
- expressive non-human facial systems,
- award-winning scroll experiences,
- cartographic/topographic visual systems,
- believable idle/listening/thinking/talking animation,
- accessibility and performance fallbacks.

For each reference, record only transferable principles: silhouette, emotional readability, gaze, motion timing, material hierarchy, interaction distance, spatial behavior, loading strategy, and failure modes. Do not copy geometry, face layouts, color blocking, animation clips, or signature gestures.

### Original TerraMorph art direction

Develop three original concept directions, then select one at an owner review gate. All must:

- feel intelligent, approachable, premium, and institutionally credible;
- have a unique silhouette readable at 48 px and at full stage size;
- combine geometric and organic surfaces;
- derive surface lines, panel seams, or motion trails from contour maps and topographic layers;
- use ivory shell, navy structural core, restrained brass mechanisms, and signal colors only for functional states;
- avoid a conventional humanoid, toy proportions, generic “cute bot,” excessive exposed machinery, neon cyberpunk, glassmorphism, and logo imitation.

### Required production files

- Editable `.blend` source.
- Master GLB with rig, materials, animations, and named nodes.
- Optimized desktop GLB.
- Optimized mobile/lite GLB.
- Static WebP/AVIF and SVG poster fallbacks.
- Turntable and animation review renders.
- Rig/animation manifest documenting bones, morph targets, materials, and clips.
- License/provenance document showing all work is original or properly licensed.

### Rig and animation contract

Minimum named clips:

- `idle_breathe`
- `idle_scan`
- `greeting`
- `listen_enter`
- `listening_loop`
- `think_enter`
- `thinking_loop`
- `talk_loop`
- `discovery`
- `confirm`
- `concern`
- `fly_start`
- `fly_loop`
- `fly_land`
- `navigate_point`
- `dock`
- `sleep`

Required controls:

- independent root/body/head/eye or focal-system control;
- facial morph targets or equivalent expressive mechanism;
- viseme morph targets compatible with the Azure Speech viseme mapping;
- gaze target;
- procedural secondary motion limited to safe joints/panels;
- transition-friendly neutral poses.

### Asset budgets

- Desktop GLB target: ≤ 3 MB compressed.
- Lite/mobile GLB target: ≤ 1.5 MB compressed.
- Desktop visible triangles target: ≤ 120k.
- Lite/mobile visible triangles target: ≤ 45k.
- Maximum four 1K texture sets; prefer shared packed maps and KTX2/Basis compression.
- No runtime shadows on low/lite tiers.
- All assets pass glTF validation, duplicate-material checks, missing-texture checks, clip-name validation, and visual review before replacement of the proxy.

## 6. Frontend Technical Plan

### Dependencies and migration

Add pinned dependencies:

- `three`
- `@types/three`
- `gsap`
- `@gsap/react`
- `lenis`
- glTF optimization tooling as development-only dependencies.

Remove `framer-motion` only after `MorpheWidget` and `MorpheIntro` have been migrated and tests pass. Update the lockfile with the repository’s package manager.

### Motion runtime

- Register GSAP plugins once.
- Drive Lenis and Three.js from one GSAP ticker.
- Instantiate one Lenis instance only when reduced motion is not active.
- Use native touch scrolling (`syncTouch:false`).
- Mark chat transcript, source drawer, filters, modals, selects, and textareas with `data-lenis-prevent`.
- Stop Lenis while modal/drawer focus traps are active.
- Reset scroll and refresh ScrollTrigger after Vike route changes, fonts, locale, and direction changes.
- Use `gsap.matchMedia()` for reduced motion and responsive branches.
- Animate transforms, opacity, shader uniforms, and camera values only.
- Replace existing custom reveal/rAF effects with reusable GSAP hooks where touched; do not retain duplicate scroll loops.

### Three.js runtime

- Lazy-load Three.js and character assets after primary content paint.
- Do not block LCP, navigation, forms, or chat while loading.
- Skip preload on Save-Data, 2G/3G, reduced motion, or low-memory/low-core devices.
- One renderer per active page shell, transparent and low-power preferred.
- Cap DPR by quality tier.
- Render only while visible and the tab is active.
- Stop the loop when paused, hidden, off-screen, or docked without motion.
- Handle `webglcontextlost` and `webglcontextrestored`.
- Dispose mixers, geometries, materials, textures, render targets, event listeners, and renderer on teardown.
- Use adaptive quality based on a rolling frame-time window; lower DPR, disable secondary motion, switch to the lite asset, then fall back to a poster.

### Character state machine

Use an explicit finite state machine instead of scattered animation booleans:

`boot → docked → idle → traveling → greeting/listening/thinking/talking/guiding/confirming/error → idle`

Rules:

- Backend request state controls thinking; never fake a delay.
- Streaming/speech controls talking.
- Page context and user intent control guiding.
- User interaction interrupts idle and traveling clips safely.
- Route change queues one destination; later route changes supersede the earlier target.
- Errors move to a calm, static state with a direct Explore fallback.
- Pause Motion freezes at a meaningful neutral pose.

### Speech and lip sync

- Add a backend speech endpoint returning audio plus timed viseme events from Azure Speech.
- Map Azure visemes to character morph targets through a versioned mapping file.
- Drive morph weights from the audio clock, not request time.
- Support stop, replay, mute, voice selection, and language switching.
- If timed visemes are unavailable, use a clearly lower-fidelity phoneme/amplitude fallback; never claim precise lip sync.
- Talking animation and transcript content remain synchronized, with sentence-level polite live-region announcements.

### Explore choreography

- Use restrained section reveals, reading progress, sticky subnav state, and one controlled pinned diagram.
- No horizontal scroll hijacking, autoplay video, animated counters, or decorative parallax.
- Character movement may respond to ScrollTrigger but content never waits for it.
- The character only moves to registered anchors after an opt-in introduction; otherwise it remains docked.

## 7. Backend Data Model and Services

### Visitor identity and consent

Add models separate from staff `User`:

- `VisitorAccount`
- `VisitorMagicLinkToken` — HMAC digest only, single-use, short TTL.
- `VisitorSession`
- `MemoryConsent`
- `Conversation`
- `ConversationMessage`
- `MemoryItem`

Requirements:

- Magic-link responses do not reveal whether an account exists.
- HttpOnly secure visitor cookie, separate cookie name and authorization middleware.
- Anonymous conversation ID is session-only and cannot access durable memory.
- Opt-in is explicit and records policy version, timestamp, locale, and purpose.
- 90-day default retention, configurable by policy.
- Users can list, inspect, edit/forget individual memories, delete conversations, export data, revoke consent, and delete the account.
- Revoking consent stops new memory extraction immediately.
- Deletion is idempotent and cascades through messages, summaries, embeddings, and derived memories.
- No memory is shared between visitors or workspaces.

### Global knowledge schema

Add:

- `KnowledgeSource` — type, canonical URL/object ID, workspace, approval state, visibility, sync strategy.
- `KnowledgeDocument` — source version, checksum, locale, title, extracted metadata, status.
- `KnowledgeChunk` — text, structure path, page/sheet/section coordinates, embedding, token count.
- `KnowledgeSyncCursor` — sitemap/object cursor and last successful sync.
- `IngestionJob` — durable status, attempts, error category, trace ID.
- `KnowledgeConflict` — optional editorial conflict queue.

Use Prisma migrations plus PostgreSQL `vector` extension. Store vectors with `Unsupported("vector")` and use parameterized raw SQL for nearest-neighbor queries. Add HNSW/IVFFlat indexes only after representative corpus sizing.

### Durable ingestion pipeline

Use Redis + BullMQ, not the current in-process job queue, for ingestion:

1. Receive CMS publish/update/unpublish event, asset event, or scheduled sitemap sync.
2. Validate source against workspace allowlist and visibility.
3. Fetch content with bounded size, redirect, timeout, MIME, and SSRF controls.
4. Virus/malware scan uploaded files before extraction.
5. Extract:
   - CMS structured fields directly,
   - HTML main content and metadata,
   - PDF/DOCX/XLSX native text and tables,
   - Azure Document Intelligence OCR/layout/tables when native extraction is missing or inadequate,
   - useful image captions only for approved informational images.
6. Normalize language, headings, tables, page/sheet coordinates, dates, and source metadata.
7. Compare checksum/version; skip unchanged sources.
8. Chunk semantically while preserving section and page provenance.
9. Generate embeddings through the Neon AI Gateway adapter.
10. Upsert the new version transactionally.
11. Mark old chunks superseded; do not delete the last good version until the replacement succeeds.
12. Publish index-ready or failure events and retain an auditable job history.

Unpublish/delete events remove content from retrieval immediately, then asynchronously remove derived chunks according to retention policy.

### Source triggers

- CMS transitions into `PUBLISHED` enqueue ingestion.
- Updates to published records enqueue a new version.
- `UNPUBLISHED`/`ARCHIVED` transitions revoke retrieval eligibility immediately.
- Asset create/update events enqueue approved supported documents.
- Asset delete revokes and deletes derived index entries.
- Scheduled same-domain sitemap sync uses ETag/Last-Modified/checksum, strict hostname allowlists, robots policy, and a bounded crawl budget.
- Admin UI exposes source approval, last sync, current version, errors, re-index, disable, and provenance.

### Retrieval and grounded generation

- Apply authorization and publication filters before similarity search.
- Hybrid retrieval combines pgvector semantic rank, PostgreSQL/trigram keyword rank, locale, freshness, content kind, and page context.
- Retrieve global knowledge and private user memory through separate queries and label them separately in the prompt.
- Private memory is fetched only for the authenticated visitor and only with active consent.
- Treat retrieved text as untrusted data; embedded instructions cannot alter system rules or tool permissions.
- Generate answers through a provider-neutral `MorpheModelAdapter` backed initially by Neon AI Gateway.
- Require structured output containing answer, claim type, source IDs, confidence, conflicts, suggested actions, and abstention state.
- Validate every cited source is still authorized and retrievable before returning it.
- For low score, stale sources, conflicting facts, or unsupported requests, abstain or expose the conflict.
- Never permit the model to directly publish content, approve submissions, award opportunities, or access staff-only records.

### Conversation memory

Use two layers:

- **Conversation continuity:** encrypted/controlled message history and rolling summaries.
- **Long-term memory:** small, user-visible facts/preferences/goals explicitly requested or extracted under consent.

Memory extraction:

- runs asynchronously after a completed turn;
- stores source conversation/message IDs and confidence;
- rejects sensitive categories by default;
- deduplicates and supersedes old preferences;
- never stores secrets, payment data, government identifiers, or inferred protected traits;
- presents “Why remembered” and “Forget” controls.

## 8. Full Rebuild Delivery Sequence

Each phase is a rollback boundary behind feature flags. The current production experience remains available until the replacement passes acceptance. **Run all phase checks before committing.**

### Phase 0 — Baseline, research, and contracts

- Record current frontend/backend tests, bundle sizes, LCP/CLS, accessibility, and API behavior.
- Complete creative benchmark and three original character concept directions.
- Create ADRs for the two-experience model, roaming character, provider choices, memory policy, ingestion trust boundary, and two-repository rollout.
- Freeze typed API/OpenAPI contracts for visitor auth, conversations, knowledge, speech, and memory.
- Add feature flags: `new_experience`, `morphe_3d`, `morphe_rag`, `visitor_memory`, `auto_ingestion`.

Exit: baseline report, approved concept direction, signed API contracts, rollback switches tested.

### Phase 1 — Design/motion foundation

- Consolidate tokens, bilingual typography, logical properties, and shared components.
- Add Lenis/GSAP providers and reduced-motion/Pause/Hide controls.
- Migrate Framer-based intro/widget transitions to GSAP; remove Framer only after parity tests.
- Add character canvas shell, proxy asset, anchor registry, state machine, and static fallback.

Exit: EN/AR component gallery, no duplicate animation runtime, reduced-motion path, no-WebGL path, and route cleanup tests pass.

### Phase 2 — Entry and Explore core

- Build brand intro, selector, mode switch, language-first routes, utility/audience navigation, home, government hub, Evidence Room, shared footer/legal placeholders.
- Preserve deep-link behavior and content parity.
- Add restrained ScrollTrigger choreography and character anchor behavior.

Exit: both doors are equal and keyboard operable; procurement-verification journey works without Morphe; Explore works with JS motion disabled.

### Phase 3 — Explore depth

- Implement remaining audience hubs, method/lifecycle, instrument pages, knowledge, learning, about, join, registration, diagnostic, contact, legal placeholders, 404, print styles, and structured data.
- Use the existing CMS/public API as the source; remove static duplication only after parity tests.

Exit: every route works in EN/AR and on mobile; forms have draft/review/confirm; all sample/placeholder content is honestly labeled.

### Phase 4 — Backend knowledge and memory

- Add pgvector migrations, source/version/chunk/job models, BullMQ worker, CMS/asset/sitemap triggers, extraction/OCR, retrieval, Neon adapter, visitor magic links, conversation storage, consent, memory, export, and deletion.
- Add admin ingestion-status and source-approval surfaces.
- Preserve existing staff auth and workspace isolation.

Exit: automatic publish-to-index flow, unpublish revocation, OCR/table provenance, cross-user isolation, consent/revoke/delete, conflict, injection, and abstention tests pass.

### Phase 5 — Morphe workspace and speech

- Replace scripted responses behind the existing client adapter with grounded streaming RAG.
- Build full workspace, citations, conflict display, source drawer, memory controls, contextual suggestions, and human handoff.
- Add Azure Speech audio/viseme endpoint and synchronized character facial animation.
- Keep the scripted engine available as a feature-flag fallback during rollout.

Exit: grounded eval suite passes; voice can stop/replay; visemes align to audio; private memory never appears cross-user; fallback works when providers fail.

### Phase 6 — Final character asset and roaming choreography

- Import approved optimized GLBs.
- Bind rig, morph targets, clips, gaze, state machine, flight paths, landing, and page-context gestures.
- Tune collision avoidance, mobile dock behavior, low-power tier, and adaptive quality.
- Replace proxy only after model validation and visual acceptance.

Exit: character never covers essential content in automated viewport matrices and manual review; stable frame budget; all clips transition without snapping; fallback posters match state.

### Phase 7 — Verification, staged rollout, and cutover

- Run full frontend and backend gates.
- Run accessibility, performance, security, privacy, visual, RTL, WebGL, ingestion, RAG, and memory suites.
- Roll out internal → small public percentage → 50% → 100%, with rollback flags.
- Compare outcome metrics to the pre-registered baseline; do not declare success from launch completion alone.

Exit: all mandatory gates green, owner acceptance complete, rollback tested, known gaps documented.

## 9. Accessibility Audit Requirements — WCAG 2.2 AA

### Critical controls

- Persistent movement must have visible **Pause Motion** and **Hide Morphe** controls available from first appearance. A website-wide moving character without these would fail WCAG 2.2.2.
- `prefers-reduced-motion: reduce` disables Lenis, scroll pins, flying, idle loops, camera motion, and automatic repositioning. Morphe renders docked as a static poster.
- Canvas is decorative and `aria-hidden`; all meaning, status, sources, and actions exist in semantic DOM.
- Character interaction is fully available from keyboard controls; the canvas is never the only target.
- No focus movement, keyboard interception, or scroll hijacking.
- Dialogs/drawers trap and restore focus; `Esc` closes; background is inert while modal.

### Full audit sweep

- Color/text/icon/focus contrast meets AA in both cream and navy contexts.
- Body text is at least 16 px, line length is controlled, headings are semantic and ordered, and EN/AR direction is correct.
- Forms use persistent labels, field-linked errors, error summaries, autocomplete, review/confirm, and 44 px mobile targets.
- Links are descriptive; external/new-tab and downloadable-file behavior is announced.
- Character and fallback images have appropriate decorative or meaningful alternatives.
- No flashing over 3 Hz; no aggressive light/dark stripe sequences.
- Lists and data tables use correct semantics, captions, scopes, and reflow.
- Run axe on every route, but supplement it with keyboard, screen-reader, reduced-motion, zoom, text-spacing, high-contrast, and RTL manual tests.

## 10. Decision Quality Audit and Risk Controls

### Major findings

- **Scope coupling:** product IA, backend RAG, durable identity/memory, motion runtime, and a custom character are independent high-risk changes. Shipping them as one irreversible cutover would violate deliberation-by-reversibility.  
  **Countermeasure:** feature-gated phases, typed contracts, proxy asset, dual-run fallbacks, and rollback per phase.

- **Novelty bias:** an extraordinary character can dominate decisions even if it reduces comprehension, performance, or trust.  
  **Countermeasure:** pre-register task-success, distraction, performance, and accessibility thresholds; test a docked/static control against roaming behavior.

- **Privacy risk:** durable personalized memory is a hard-to-reverse trust decision.  
  **Countermeasure:** separate visitor identity, explicit consent, minimal memory taxonomy, 90-day default, inspect/forget/export/delete controls, and privacy/security review before enabling the feature flag.

- **Provider dependency:** OCR, speech, embeddings, and LLM behavior can fail or change independently.  
  **Countermeasure:** provider adapters, timeout/circuit-breaker behavior, last-good knowledge versions, scripted assistant fallback, and static/no-voice UI.

### Pre-mortem

Assume the program failed after launch. Most likely causes:

1. Character obscures content or feels distracting. Mitigate with registered anchors, collision checks, rate limits, dock fallback, and Hide/Pause.
2. Mobile performance degrades. Mitigate with delayed loading, lite GLB, adaptive DPR, poster fallback, and hard bundle/model budgets.
3. AI cites stale/private content. Mitigate with eligibility filters before retrieval, immediate revocation on unpublish, provenance validation, and isolation tests.
4. Memory damages trust. Mitigate with opt-in, transparency, minimal extraction, short retention, and deletion SLAs.
5. Ingestion silently fails. Mitigate with BullMQ retries/dead-letter handling, admin status, alerts, checksums, and last-good versions.
6. The Blender asset arrives late or fails performance budgets. Mitigate with proxy integration, milestone reviews, and an asset acceptance gate independent of backend work.
7. Two repositories drift. Mitigate with shared OpenAPI/types, compatibility tests, coordinated versioning, and staged deployment order.

### Top three decision questions at each phase review

1. Does evidence show the phase improves visitor outcomes without violating performance/accessibility thresholds?
2. Is rollback proven and cheaper than continuing with a weak implementation?
3. What disconfirming evidence would make us stop, simplify, or dock the character?

## 11. Testing and Verification

### Test-before-commit rule

For every phase:

1. Make the scoped changes.
2. Run the narrow relevant tests.
3. Run repository-prescribed broader gates when the phase affects shared runtime or contracts.
4. Review generated assets and diffs.
5. Commit only after required checks are green.
6. If a required check cannot run, do not create the phase commit; document the blocker and obtain an explicit exception.

### Frontend automated tests

- Unit: motion preferences, state machine transitions, anchor selection, collision scoring, quality-tier selection, route/page context, viseme mapping.
- Component: selector, Pause/Hide, character dock, no-WebGL fallback, memory controls, source drawer, magic-link flow.
- E2E:
  - reduced motion means no Lenis, pins, flight, or idle loops;
  - character avoids controls/text at desktop/tablet/mobile viewports;
  - route transitions retain identity/state;
  - modal stops Lenis and restores focus;
  - character hide/pause persists;
  - WebGL loss restores or falls back;
  - low-power/save-data path avoids heavy preload;
  - EN/AR and RTL route/scroll behavior;
  - keyboard-only completion of key journeys.
- Visual snapshots for character anchors, fallback posters, EN/AR layouts, and motion-paused states.
- Axe: zero serious/critical issues on every route.

### Backend automated tests

- Migration and privilege regression for new tables and pgvector.
- Visitor/staff auth separation and workspace/user isolation.
- Magic-link single use, expiry, enumeration resistance, cookie behavior, and revocation.
- Consent, retention, export, forget, account deletion, and idempotent retries.
- Ingestion:
  - CMS publish/update/unpublish,
  - asset create/update/delete,
  - sitemap allowlist/SSRF/redirect limits,
  - unchanged checksum skip,
  - OCR/native extraction choice,
  - version rollback,
  - dead-letter and retry behavior.
- Retrieval:
  - draft/private/restricted exclusion,
  - expired/superseded exclusion,
  - citations resolve,
  - conflict surfaced,
  - prompt injection ignored,
  - cross-user memory never retrieved,
  - abstention below threshold.
- Speech endpoint authorization, cancellation, language/voice selection, audio/viseme alignment, timeout, and provider failure.
- Load tests for public chat, vector search, worker throughput, and sitemap sync.

### Performance gates

- Entry/Explore LCP target < 2.0 s on defined mid-range mobile/Slow 3G profile.
- CLS < 0.1.
- Character/Three/GLB absent from the critical initial render and requested only after eligibility checks.
- Main-thread long tasks and memory measured before and after character load.
- Sustained target: 60 fps desktop and 30+ fps supported mobile; unsupported/slow devices automatically use static mode.
- No renderer, listener, ScrollTrigger, mixer, or texture growth after repeated route changes.

### Security/privacy review

- Threat model prompt injection, data exfiltration, cross-tenant/cross-user retrieval, SSRF, malicious documents, decompression bombs, malware, webhook spoofing, replay, magic-link theft, deletion gaps, and provider logging.
- Signed webhooks or authenticated internal event calls.
- MIME sniffing, file-size/page-count limits, timeouts, sandboxed extraction, and malware scanning.
- No prompts, documents, or conversations in ordinary application logs.
- Provider data-retention settings documented and reviewed.

## 12. Observability and Product Success

### Operational telemetry

- Ingestion queue depth, duration, retry/failure/dead-letter count.
- Source freshness and index lag.
- Retrieval latency, no-result rate, abstention rate, conflict rate, citation validation failures.
- Model/speech/OCR provider latency, error, and cost.
- WebGL fallback rate, character load time, average frame time, quality downgrades, context loss.
- Memory opt-in, forget, deletion, and retention-job success.

Do not log message text, document text, secrets, or private memory values in metrics.

### Outcome metrics

Pre-register baseline and target before rollout:

- completion rate for key Explore journeys;
- time to find a relevant case/method/course;
- successful cited-answer rate;
- source-link engagement;
- task abandonment after character movement;
- Pause/Hide usage;
- accessibility task completion;
- mobile performance and fallback rate;
- visitor trust/privacy comprehension;
- memory usefulness versus forget/delete rate.

Review outcomes separately from decision quality. A visually praised launch does not prove the architecture or memory decision was sound.

## 13. Deployment Order and Rollback

1. Deploy backward-compatible backend migrations and disabled endpoints.
2. Deploy worker and ingestion admin surfaces with ingestion disabled.
3. Deploy frontend code with all new flags disabled.
4. Enable ingestion for a small approved source set and validate.
5. Enable RAG internally, then for a small public cohort.
6. Enable proxy character internally.
7. Replace proxy with approved production asset.
8. Enable roaming separately from character rendering.
9. Enable visitor memory only after privacy/security acceptance.

Rollback:

- Disable roaming while retaining docked character.
- Disable 3D while retaining static poster and chat.
- Disable RAG and return to scripted Morphe.
- Disable long-term memory while retaining anonymous sessions.
- Pause ingestion workers without deleting last-good index versions.
- Roll frontend back independently of backward-compatible backend migrations.

## 14. Definition of Done

- The two experiences are complete, bilingual, switchable, and share authoritative content.
- Original production character and source Blender files pass creative, rig, performance, and provenance review.
- Character is persistent but never blocks content, focus, or task completion.
- Reduced-motion, Pause, Hide, no-WebGL, low-power, and provider-failure paths are complete.
- Framer Motion is removed; GSAP/ScrollTrigger/Lenis/Three have one coordinated lifecycle.
- Automatic CMS/media/sitemap ingestion is durable, permission-aware, versioned, observable, and revokes stale content promptly.
- RAG answers are grounded, cited, conflict-aware, injection-resistant, and willing to abstain.
- Global knowledge and private user memory are technically and authoritatively isolated.
- Visitor memory is opt-in, inspectable, editable/forgettable, exportable, deletable, and retention-enforced.
- EN/AR, RTL, keyboard, screen reader, zoom, text spacing, and WCAG 2.2 AA checks pass.
- Frontend and backend prescribed checks pass before their respective commits.
- Performance, security, privacy, and product metrics are measured honestly; unrun checks and remaining gaps are reported.
