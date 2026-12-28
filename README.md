# AI Resume Analyzer Pro — Executive & Year 5026 Career Intelligence Platform

A full-stack, zero-storage resume evaluation, ATS calibration, and multi-horizon career forecasting application built with **React 19**, **TypeScript**, **Vite**, **Express**, and **Gemini** AI models paired with a deterministic algorithmic engine.

---

## Key Capabilities

- **Multi-Format Document Extraction (`server/routes/analysisExtractionHandler.ts`, `server/uploadValidator.ts`, `server/ocrResourceGuard.ts`)**: Parses PDF (`pdf-parse`), DOCX (`mammoth`), TXT/Markdown, and scanned image resumes (`tesseract.js` OCR with bounded concurrency queues, worker timeouts, and deterministic cleanup) using strict magic-byte and ZIP/image resource-bomb validation.
- **Calibrated Algorithmic ATS Engine (`server/atsEngine.ts`, `server/atsRuleChecks.ts`, `server/atsStructureAndImpactChecks.ts`, `server/atsBulletAnalyzer.ts`)**:
  - Single-pass `O(N)` token inverted index replacing brute-force scanning (`server/tokenIndexBm25.ts`).
  - **Okapi BM25** relevance scoring (`k1 = 1.5, b = 0.75`) against target job descriptions.
  - **Google XYZ Formula** bullet evaluation, quantified metric extraction, power-verb density, demographic bias redaction (`server/atsTaxonomy.ts`), and itemized **Score Ledger** explanations.
  - Independent LinkedIn evaluation: when no LinkedIn profile is linked, the engine marks LinkedIn as **missing / excluded** (`hasLinkedIn: false`) with zero score penalty and never fabricates profile data.
- **Year 5026 Future Intelligence Lab (`server/futureEngine.ts`, `server/futureSkillDecayAndDag.ts`, `src/components/FutureIntelligenceTab.tsx`)**:
  - **Skill Half-Life & Obsolescence Forecast**: Applies exponential decay curves ($N(t) = N_0 \cdot (0.5)^{t / t_{1/2}}$) across detected skills, projects obsolescence horizons (`projectedObsolescenceYear` / `obsolescenceWindow`), and recommends **future-proof replacements**. Supports filtering by `All`, `Obsolescence Risk`, and `Perennial`.
  - **Career Trajectory Projection (Monte Carlo Simulation)**: Runs `200–2,500` seeded `Mulberry32` + Box-Muller Gaussian stochastic trials (`src/utils/monteCarloClient.ts`) across 2026–5026 milestones (`2026`, `2028`, `2031`, `2036`, `2051`, `5026`) with interactive annual skill growth (`+5%/yr` to `+30%/yr`) and trial controls, outputting **P10 / P50 / P90** readiness envelopes, Sharpe-like resilience ratio, and probabilistic role advancements.
  - **Neural Capability Topology & Dijkstra Career Pathfinding**: Directed acyclic skill graph (`src/components/SkillNetworkGraph.tsx`, `src/components/D3CareerGraph.tsx`, `src/utils/careerGraphD3Renderer.ts`) calculating lowest-effort transition routes to resilient archetypes.
  - **SHA-256 Cryptographic Attestation & Engine Trace Log**: Tamper-evident verification digest (`node:crypto`) and collapsible runtime execution trace drawer (`src/components/EngineTraceDrawer.tsx`).
- **Modular, Resilient Frontend (`src/App.tsx`, `src/components/*`, `vite.config.ts`)**:
  - Domain-split views and overlays (`LandingWorkspace`, `WorkspaceTabsSection`, `WorkspaceOverlayHost`, `WorkspaceLinkedInModals`, `PdfAnnotatorPanel` + `PdfAnnotatorPageCanvas`, `LinkedInVerificationModal`, `ResumeBuilderModal`, `D3CareerGraph`, `LinkedInConnectionNetwork`).
  - Resilient lazy loading (`src/utils/lazyWithRetry.ts`) paired with `PanelErrorBoundary` / `AppErrorBoundary`, reload recovery for stale module graphs, Vite `optimizeDeps` pre-bundling for `react-pdf` and `pdf-lib`, and `manualChunks` vendor splitting.
  - Interactive exports for PDF, annotated PDF, DOCX, Excel, CSV (formula-injection safe), SVG trust badges, and downloadable summary notes.
- **Executive Theme System (`src/index.css`)**:
  - **Obsidian Violet (Default)**: `#09090b` (Obsidian Black), `#4c1d95` (Deep Violet), `#7e22ce` (Royal Purple), `#e11d48` (Crimson) with Light/Dark mode support.
  - **Chronos 5026**: Deep-space telemetry surface mode toggleable from the top header.

---

## Project Structure

```text
.
├── server.ts                         # Express entry point, security pipeline & Vite dev middleware
├── server/
│   ├── atsEngine.ts                  # ATS orchestration & public engine exports
│   ├── atsRuleChecks.ts              # OCR, filename & JD keyword alignment checks
│   ├── atsStructureAndImpactChecks.ts # Contact, section, bullet impact, language & timeline checks
│   ├── atsBulletAnalyzer.ts          # XYZ bullet & metric extraction analyzer
│   ├── atsTaxonomy.ts                # Canonical skills dictionary & bias signal redaction
│   ├── atsCalibration.ts             # Calibration defaults & isolated config resolver
│   ├── atsDiagnostics.ts             # Deterministic synthesis & report builder
│   ├── futureEngine.ts               # Multi-horizon resilience, Monte Carlo & SHA-256 attestation
│   ├── futureSkillDecayAndDag.ts     # Half-life profiles, retention curves & Dijkstra DAG solver
│   ├── tokenIndexBm25.ts             # Single-pass O(N) token index & Okapi BM25 scorer
│   ├── securityMiddleware.ts         # Helmet CSP, origin guard, error envelopes & payload bounds
│   ├── ssrfGuard.ts                  # DNS-rebinding & outbound fetch guard
│   ├── ssrfUrlAndIpChecks.ts         # URL normalization, CIDR & IPv4/IPv6 checks
│   ├── uploadValidator.ts            # Magic-byte, MIME/extension & polyglot checks
│   ├── ocrResourceGuard.ts           # Bounded OCR worker pool & ZIP/image limits
│   ├── tokenBucket.ts                # O(1) rate-limiting middleware
│   └── routes/
│       ├── analysisRoutes.ts         # Calibration, retrain, generate-analysis & text rescoring
│       ├── analysisExtractionHandler.ts # Multipart /api/analyze upload & document extraction
│       ├── coachRoutes.ts            # ATS Copilot chat & skill YoY growth routes
│       ├── coachEditorRoutes.ts      # Recommendation, resume builder, coach & bullet routes
│       └── linkedinRoutes.ts         # LinkedIn validation, trust verification, badge SVG & portfolio
├── src/
│   ├── App.tsx                       # Root shell & workspace state orchestration
│   ├── components/                   # Modular views, lazy modals, charts, PDF annotator & boundaries
│   ├── hooks/                        # Analysis, history, verification & export state hooks
│   └── utils/                        # API timeouts, lazy retries, exports, trust & D3 renderers
└── scripts/
    └── auditSuite.ts                 # 50 automated security, SSRF, DoS, contract, a11y & unit tests
```

---

## System Architecture

```text
+-----------------------------------------------------------------------------+
|                    Browser SPA (React 19 + Vite Code-Split)                 |
|                                                                             |
|  LandingWorkspace   | WorkspaceTabsSection    | WorkspaceOverlayHost        |
|  - PDF / DOCX / OCR | - Scorecard & Ledger    | - LinkedIn / Trust Modals   |
|  - PDF Annotator    | - Skills & D3 Network   | - ATS Gap Copilot Drawer    |
|  - LinkedIn Sync    | - Career / Forecast Lab | - Resume Builder & Exports  |
|  - lazyWithRetry + PanelErrorBoundary + apiFetchWithTimeout                 |
+--------------------------------------+--------------------------------------+
                                       | HTTPS / JSON (2MB limit) & Multipart (15MB)
                                       v
+-----------------------------------------------------------------------------+
|                        Express Backend Gateway (server.ts)                  |
|                                                                             |
|  Middleware, Security & Observability Pipeline                              |
|  - Helmet CSP + Permissions-Policy + Origin Guard (securityMiddleware.ts)   |
|  - X-Request-Id correlation IDs, CRLF/query-safe logs & graceful shutdown   |
|  - Magic-byte file validation + ZIP/PNG resource bomb limits                |
|  - Recursive payload bounds (shape, depth, keys, lengths, node count, `$*`) |
|  - Token Bucket limiters (global 150, AI 60, uploads 45, LinkedIn 30)       |
|  - XML boundary tagging (`<untrusted_*>`) + `systemInstruction` isolation   |
|  - Secret redaction interceptor & `{ error, code, requestId }` envelopes    |
+---------------+-----------------------------+-------------------------------+
                |                             |
                v                             v
+---------------------------------------+   +---------------------------------+
| Modular Route Handlers & Core Engines |   | Gemini & SSRF Defense Layer     |
| - analysisRoutes + ExtractionHandler  |   | - server/geminiClient.ts        |
| - coachRoutes + coachEditorRoutes     |   |   (Key failover + model router) |
| - linkedinRoutes.ts                   |   | - ssrfGuard + ssrfUrlAndIpChecks|
| - atsEngine + Rule/Impact Checks      |   |   (CIDR/DNS-rebinding blocker)  |
| - futureEngine + SkillDecayAndDag     |   | - server/groundingService.ts    |
+---------------------------------------+   +---------------------------------+
```

---

## Security, Governance & Reliability Architecture

1. **Zero-Persistence Memory Processing**: Uploaded resumes are processed in memory (`multer.memoryStorage()`) and never written to server disk or external databases; browser privacy purge helpers clear sensitive keys on demand (`src/utils/sessionPrivacy.ts`).
2. **Input, File & Resource DoS Protection**:
   - File uploads enforce a `15 MB` cap, single-file restriction, MIME/extension allowlists, binary magic-byte inspection (`%PDF-`, DOCX ZIP validation, PNG/JPEG/WEBP/BMP/TIFF headers, PE/ELF/Mach-O/shebang/HTML/SVG polyglot/null-byte rejection), `MAX_PDF_PAGES` (`30`) ceiling, PNG dimension-bomb protection, and DOCX ZIP central-directory expansion checks.
   - JSON & URL-encoded payloads enforce a `2 MB` body cap, object-shape validation on non-GET mutations, and recursive bounds (`validatePayloadBounds`) rejecting prototype-modifying keys (`__proto__`, `constructor`, `prototype`), operator-prefixed keys (`$*`), excessive nesting depth (`>15`), oversized arrays/strings, key counts/lengths, and wide fan-out bombs.
3. **AI Prompt Boundary & Output Validation**:
   - All user-supplied resume text, job descriptions, bullet points, LinkedIn contexts, and chat history pass through `sanitizePromptInput` (control character stripping, `<`/`>` neutralization, bounded lengths) and `<untrusted_*>` boundary tags paired with `config.systemInstruction` security directives.
   - Structured AI outputs undergo post-parse schema normalization, finite score clamping (`0..100`), array length caps, and persona allowlisting (`scanner | recruiter | strategist`).
4. **SSRF, DNS-Rebinding & Grounding Guards (`server/ssrfGuard.ts`, `server/ssrfUrlAndIpChecks.ts`, `server/groundingService.ts`)**:
   - Outbound portfolio verification and grounding URIs resolve DNS before connection, disallow redirects, cap response bytes/timeouts, and fail closed on loopback, RFC1918 private networks, CGNAT, link-local cloud metadata (`169.254.169.254`), NAT64/Teredo/6to4 IPv6 transitions, wildcard rebinding domains, and multi-record private DNS answers.
   - LinkedIn endpoints enforce an explicit `linkedin.com` host allowlist and safe handle parsing (`parseSafeLinkedInUsername`).
5. **Workload, Observability & Graceful Shutdown**:
   - An `O(1)` **Token Bucket** middleware (`server/tokenBucket.ts`) meters every `/api/*` endpoint (`150` global, `60` AI, `45` upload, `30` LinkedIn/portfolio) and emits `X-RateLimit-Remaining`, `X-RateLimit-Limit`, `X-RateLimit-Reset`, and `Retry-After` headers.
   - Every error response uses a consistent `{ error, code, requestId }` JSON envelope correlated with `X-Request-Id`. Logs strip CRLF/query strings, redact secrets via `redactSecrets`, unknown `/api/*` paths return JSON `404`, and `SIGTERM`/`SIGINT` triggers graceful HTTP + Vite shutdown.
6. **Client Resilience & Accessibility**:
   - Outbound client API calls enforce bounded deadlines via `apiFetchWithTimeout` while preserving caller `AbortSignal` cancellation and structured recovery hints (`parseApiErrorResponse`).
   - Lazy views and overlays use `lazyWithRetry` inside `PanelErrorBoundary` so transient network or dev-server restart errors recover cleanly without crashing the whole workspace.
   - Interactive tabs, drawers, modals, and D3 graphs expose semantic ARIA roles (`tablist`, `dialog`, `progressbar`, `region`, `img`), keyboard navigation, and `Escape` dismissal.
7. **Output & Export Safety**:
   - SVG trust badges escape dynamic text via `escapeXml` and serve with `X-Content-Type-Options: nosniff` and sandboxed `Content-Security-Policy`.
   - External UI links validate strictly via `toSafeExternalHref` (`http:`/`https:` only), CSV exports neutralize formula injection, and PDF/DOCX/Excel exports sanitize control/WinAnsi bytes and filenames (`src/utils/pdfTextHelpers.ts`, `src/utils/fileDownload.ts`).

---

## API Surface

| Method | Endpoint | Router | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | `server.ts` | Service readiness and Gemini configuration status (non-sensitive) |
| `POST` | `/api/analyze` | `analysisExtractionHandler.ts` | Multipart resume upload, magic-byte/resource check, text/OCR extraction, and baseline ATS rules run |
| `GET` | `/api/model/calibration` | `analysisRoutes.ts` | Read immutable baseline ATS scoring weights and strictness epoch |
| `POST` | `/api/model/retrain` | `analysisRoutes.ts` | Request-isolated calibration & deterministic score simulation (zero shared tenant state mutation) |
| `POST` | `/api/generate-analysis` | `analysisRoutes.ts` | Bounded AI + deterministic resume evaluation, itemized ledger, and Year 5026 projections |
| `POST` | `/api/ats-analyze-text` | `analysisRoutes.ts` | Real-time re-scoring of edited resume text |
| `POST` | `/api/expand-recommendation` | `coachEditorRoutes.ts` | Detailed explanation and copy-ready bullet examples for a recommendation |
| `POST` | `/api/generate-ats-resume` | `coachEditorRoutes.ts` | Converts raw resume text into a bounded, structured ATS-compliant JSON resume |
| `POST` | `/api/resume-coach` | `coachEditorRoutes.ts` | Interactive resume coaching and validated structured resume updates |
| `POST` | `/api/improve-bullet` | `coachEditorRoutes.ts` | Google XYZ metric injection and quantified bullet variations |
| `POST` | `/api/ats-chat` | `coachRoutes.ts` | Multi-turn ATS gap scanner (`scanner`/`recruiter`/`strategist`) and one-click patch generator |
| `POST` | `/api/skills/yoy-growth` | `coachRoutes.ts` | Search-grounded Year-over-Year skill demand velocity & trend classification |
| `POST` | `/api/linkedin/validate` | `linkedinRoutes.ts` | Strict `linkedin.com` URL/handle format validation |
| `POST` | `/api/linkedin/retrieve` | `linkedinRoutes.ts` | Bounded LinkedIn profile lookup / handle-scoped synthesis |
| `POST` | `/api/linkedin/verify-trust` | `linkedinRoutes.ts` | Cross-vector resume vs. LinkedIn credibility verification with clamped trust weights |
| `GET` | `/api/linkedin/trust-badge.svg` | `linkedinRoutes.ts` | XML-escaped, sandbox-CSP SVG credibility badge generator |
| `POST` | `/api/verify-portfolio` | `linkedinRoutes.ts` | SSRF- & DNS-rebinding-hardened portfolio / GitHub URL reachability verification |

Unknown `/api/*` paths return JSON `404` (`{ "error": "API endpoint not found.", "code": "ENDPOINT_NOT_FOUND" }`) rather than falling through to SPA HTML.

---

## Local Setup & Scripts

### Prerequisites
- Node.js `>= 20`
- Optional environment variables in `.env` (see `.env.example`; never commit secrets):
  - `GEMINI_API_KEY` (primary Gemini API key)
  - `GEMINI_API_KEY_2` (optional failover Gemini key)
  - `APP_URL` (hosted origin URL used by `createApiOriginGuardMiddleware`)

### Commands
```bash
# Install dependencies
npm install

# Run full-stack development server on port 3000 (Express + Vite middleware)
npm run dev

# Typecheck TypeScript across client and server
npm run lint

# Run automated 50-test security, SSRF, DoS, contract, a11y & unit audit suite (server must be running on port 3000)
npm run test:audit

# Build production client bundle (dist/) and bundled server (dist/server.cjs)
npm run build

# Start production server
npm start
```

> **Tip**: Restart the dev server (`npm run dev`) before re-running `npm run test:audit` back-to-back so per-IP token-bucket rate limiters start fresh.
