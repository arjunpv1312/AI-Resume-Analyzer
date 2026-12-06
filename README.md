# AI Resume Analyzer Pro — Executive & Year 5026 Career Intelligence Platform

A full-stack, zero-storage resume evaluation, ATS calibration, and multi-horizon career forecasting application built with **React 19**, **TypeScript**, **Vite**, **Express**, and **Gemini 4 / 3.1** AI models paired with a deterministic algorithmic engine.

---

## Key Capabilities

- **Multi-Format Document Extraction (`server.ts`)**: Parses PDF (`pdf-parse`), DOCX (`mammoth`), TXT/Markdown, and scanned image resumes (`tesseract.js` OCR with automatic worker lifecycle cleanup) using magic-byte signature validation.
- **Calibrated Algorithmic ATS Engine (`server/atsEngine.ts`)**:
  - Single-pass `O(N)` token inverted index replacing brute-force scanning.
  - **Okapi BM25** relevance scoring (`k1 = 1.5, b = 0.75`) against target job descriptions.
  - **Google XYZ Formula** bullet evaluation, quantified metric extraction, power-verb density, and itemized **Score Ledger** explanations.
  - Independent LinkedIn evaluation: when no LinkedIn profile is linked, the engine marks LinkedIn as **missing / excluded** (`hasLinkedIn: false`) with zero score penalty and never fabricates profile data.
- **Year 5026 Future Intelligence Lab (`server/futureEngine.ts`, `src/components/FutureIntelligenceTab.tsx`)**:
  - **Skill Half-Life & Obsolescence Forecast**: Applies exponential decay curves ($N(t) = N_0 \cdot (0.5)^{t / t_{1/2}}$) across detected skills, projects when popular technologies are expected to become obsolete (`projectedObsolescenceYear` / `obsolescenceWindow`), and recommends **future-proof replacements**. Supports filtering by `All`, `Obsolescence Risk`, and `Perennial`.
  - **Career Trajectory Projection (Monte Carlo Simulation)**: Runs `200–2,500` seeded `Mulberry32` + Box-Muller Gaussian stochastic trials (`src/utils/monteCarloClient.ts`) across 2026–5026 milestones (`2026`, `2028`, `2031`, `2036`, `2051`, `5026`) with interactive annual skill growth (`+5%/yr` to `+30%/yr`) and trial controls, outputting **P10 / P50 / P90** readiness envelopes, Sharpe-like resilience ratio, and probabilistic role advancements.
  - **Neural Capability Topology & Dijkstra Career Pathfinding**: Directed acyclic skill graph (`src/components/SkillNetworkGraph.tsx`) calculating lowest-effort transition routes to resilient archetypes.
  - **SHA-256 Cryptographic Attestation & Engine Trace Log**: Tamper-evident verification digest (`node:crypto`) and collapsible runtime execution trace drawer (`src/components/EngineTraceDrawer.tsx`).
- **Executive Theme System (`src/index.css`)**:
  - **Obsidian Violet (Default)**: `#09090b` (Obsidian Black), `#4c1d95` (Deep Violet), `#7e22ce` (Royal Purple), `#e11d48` (Crimson) with Light/Dark mode support.
  - **Chronos 5026**: Deep-space telemetry surface mode toggleable from the top header.

---

## System Architecture

```text
+-----------------------------------------------------------------------------+
|                           Browser SPA (React 19 + Vite)                     |
|                                                                             |
|  Upload & Parse UI  |  Scorecard & Ledger  |  ATS Copilot  | Year 5026 Lab  |
|  - PDF / DOCX / OCR |  - Itemized Reasons  |  - Multi-turn | - Half-Life    |
|  - LinkedIn Sync    |  - Missing Notice    |  - 1-Click    | - Monte Carlo  |
|  - Obsidian/5026 UI |  - History Diff      |    Patches    | - Dijkstra DAG |
+--------------------------------------+--------------------------------------+
                                       | HTTPS / JSON (2MB limit) & Multipart (15MB)
                                       v
+-----------------------------------------------------------------------------+
|                        Express Backend Gateway (server.ts)                  |
|                                                                             |
|  Security & Resilience Layer                                                |
|  - Magic-byte file validation + strict MIME/extension allowlists            |
|  - Payload structure guard (blocks prototype keys, `$` operators, >15 depth)|
|  - Token Bucket limiters (global 150, AI 60, uploads 45, LinkedIn 30)       |
|  - Emits `X-RateLimit-Remaining`, `X-RateLimit-Limit`, `Retry-After` headers|
|  - XML boundary tagging (`<untrusted_*>`) + character escaping on AI prompts|
|  - Response secret redaction interceptor & sanitized error responses        |
+---------------------+-----------------------------------+-------------------+
                      |                                   |
                      v                                   v
+---------------------------------------+   +---------------------------------+
| Deterministic Algorithmic Core        |   | Gemini API Failover Layer       |
| (server/atsEngine.ts & futureEngine)  |   | (`@google/genai`)               |
| - O(N) Inverted Index & Okapi BM25    |   | - Primary / Secondary key pool  |
| - Exponential Half-Life Decay Model   |   | - `gemini-4-hydrogen` &         |
| - Mulberry32 + Box-Muller Monte Carlo |   |   `gemini-3.1-flash-lite`       |
| - Dijkstra Capability Pathfinding     |   | - Automatic deterministic       |
| - Node `crypto` SHA-256 Attestation   |   |   fallback if API quota limits  |
+---------------------------------------+   +---------------------------------+
```

---

## Security & Reliability Architecture

1. **Zero-Persistence Memory Processing**: Uploaded resumes are processed in memory (`multer.memoryStorage()`) and never written to server disk or external databases.
2. **Input & File Validation**:
   - File uploads enforce a `15 MB` cap, single-file restriction, MIME/extension allowlists, and binary magic-byte inspection (`%PDF-`, ZIP/DOCX `PK`, PNG/JPEG/WEBP/BMP/TIFF headers, PE/ELF/null-byte rejection for plain text).
   - JSON & URL-encoded payloads enforce a `2 MB` body cap and recursive inspection rejecting prototype-modifying keys (`__proto__`, `constructor`, `prototype`), operator-prefixed object keys (`$*`), and nesting deeper than 15 levels.
3. **AI Prompt Boundary Protection**:
   - All user-supplied resume text, job descriptions, bullet points, LinkedIn contexts, and chat history pass through `sanitizePromptInput` (control character stripping, `<`/`>` neutralization, bounded lengths) and are wrapped in `<untrusted_*>` boundary tags paired with an explicit system security boundary directive.
4. **Workload, Brute-Force & Resource Guardrails**:
   - An `O(1)` **Token Bucket** middleware (`server/tokenBucket.ts`) meters every `/api/*` endpoint (`150` burst / continuous refill) and emits `X-RateLimit-Remaining`, `X-RateLimit-Limit`, `X-RateLimit-Reset`, and `Retry-After` headers. Tighter buckets protect AI generation (`60`), file uploads (`45`), and LinkedIn token/profile endpoints (`30`) against brute-force and credential stuffing bursts.
   - Tesseract OCR workers always execute inside `try ... finally` blocks calling `worker.terminate()` to prevent thread/memory leaks on malformed files.
5. **Output Safety & Error Hygiene**:
   - SVG trust badges escape dynamic text via `escapeXml` and serve with `X-Content-Type-Options: nosniff` and sandboxed inline `Content-Security-Policy`.
   - LinkedIn URL validation enforces an explicit `linkedin.com` host allowlist.
   - All API errors return generic user-facing messages without internal stack traces or error objects, backed by a global `redactSecrets` JSON response interceptor.

---

## API Surface

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Service readiness and AI configuration status (non-sensitive) |
| `POST` | `/api/analyze` | Multipart resume upload, magic-byte check, text/OCR extraction, and baseline ATS rules run |
| `POST` | `/api/generate-analysis` | Full AI + deterministic resume evaluation, itemized ledger, and Year 5026 projections |
| `POST` | `/api/expand-recommendation` | Detailed explanation and copy-ready bullet examples for a recommendation |
| `POST` | `/api/generate-ats-resume` | Converts raw resume text into a structured ATS-compliant JSON resume |
| `POST` | `/api/resume-coach` | Interactive resume coaching and structured JSON updates |
| `POST` | `/api/improve-bullet` | Google XYZ metric injection and quantified bullet variations |
| `POST` | `/api/ats-chat` | Multi-turn ATS gap scanner and one-click resume patch generator |
| `POST` | `/api/ats-analyze-text` | Real-time re-scoring of edited resume text |
| `POST` | `/api/linkedin/validate` | LinkedIn URL/handle format validation |
| `POST` | `/api/linkedin/retrieve` | OAuth profile sync or handle-scoped profile synthesis |
| `POST` | `/api/linkedin/verify-trust` | Cross-vector resume vs. LinkedIn credibility verification |
| `GET` | `/api/linkedin/trust-badge.svg` | Sanitized SVG credibility badge generator |
| `GET` / `POST` | `/api/model/calibration`, `/api/model/retrain` | Read or update ATS scoring weights and strictness epoch |
| `GET` | `/api/trend` | Role demand index time-series (`1-month` to `12-month`) |

---

## Local Setup & Scripts

### Prerequisites
- Node.js `>= 20`
- Optional environment variables in `.env` (never commit secrets):
  - `GEMINI_API_KEY` (primary Gemini API key)
  - `GEMINI_API_KEY_2` (optional failover key)

### Commands
```bash
# Install dependencies
npm install

# Run full-stack development server on port 3000 (Express + Vite middleware)
npm run dev

# Typecheck TypeScript across client and server
npm run lint

# Build production client bundle (dist/) and bundled server (dist/server.cjs)
npm run build

# Start production server
npm start
```
