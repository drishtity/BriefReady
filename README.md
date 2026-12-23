# BriefReady — Clarity Before Commitment

**Team:** Team CodeX  
**Edition:** Hackathon Round 1 — Functional AI-Powered MVP  
**Tagline:** *Clarity Before Commitment.*

BriefReady converts unstructured client messages into structured, evidence-backed project requirements—strictly separated into **CONFIRMED**, **UNCLEAR**, **MISSING**, and **Potential Contradictions (CONFLICTS)**—without inventing details or presenting assumptions as agreed facts.

---

## Core Capabilities & Standout Round 1 Features

1. **Genuine Server-Side AI Integration (Google Gemini Primary + OpenAI Alternative)**
   - Modular server-side provider layer using native `fetch` with strict JSON output, Zod schema validation, timeout handling, and HTTP 429 rate-limit reporting.
   - Gemini API key is passed safely via the `x-goog-api-key` HTTP header (never in URLs or client bundles).
   - Honest `AI_NOT_CONFIGURED` error state when no API key is configured—never fabricates AI results.

2. **Interactive Client Clarification Workflow (Feature 1)**
   - Prioritised questions grouped by **`CRITICAL`**, **`IMPORTANT`**, and **`OPTIONAL`**.
   - Record client answers directly inside each question and explicitly click **Confirm as Resolved**.
   - Confirmed answers remain clearly distinguishable (`[Confirmed via Clarification]`) from original client evidence and automatically update the **Project Brief** and **Pre-Project Checklist** blocker badges.

3. **Evidence-to-Requirement Bidirectional Navigation (Feature 2)**
   - Every `CONFIRMED` and `UNCLEAR` item (plus both sides of any detected conflict) cites exact verbatim substrings from the original request.
   - Supports multiple evidence references (`additionalEvidence[]`) per requirement.
   - Clicking a requirement card highlights and scrolls to its exact quote in the sticky **Original Request** panel; clicking a highlighted quote scrolls to and expands the matching requirement card.

4. **Professional PDF Export (Feature 3)**
   - Export the complete **14-section Project Brief** directly to a styled, multi-page downloadable PDF via `jsPDF` with BriefReady branding, Team CodeX attribution, honest source metadata, draft disclaimer, and page numbers—zero fake data or invented accuracy scores.

5. **Deterministic Demo Mode (`NOT AI-GENERATED`)**
   - Works without an API key using local rule-based extraction, contextual ambiguity detection, and contradiction checks.
   - Includes **3 clearly labelled example scenarios**:
     - Small Business Website
     - Mobile Application Development
     - E-commerce Website

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide React
- **Backend:** Next.js Server-Side API Routes (`runtime = "nodejs"`), Zod schema validation
- **AI Providers:** Google Gemini API (primary, default `gemini-3.5-flash-lite`) & OpenAI API (alternative, default `gpt-4o-mini`)
- **PDF Export:** `jsPDF` (client-side vector PDF generation, zero headless-browser dependencies)
- **Testing:** Vitest unit & integration test suites
- **Deployment:** Vercel / GitHub-ready

---

## Environment Variables Setup

Copy `.env.example` to `.env.local` in the project root:

```bash
cp .env.example .env.local
```

### Option A — Google Gemini API (Recommended Primary Provider)
1. Create an API key in [Google AI Studio](https://aistudio.google.com/apikey).
2. Add to `.env.local`:
```env
AI_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
```
*(You can also set `GEMINI_MODEL=gemini-3.5-flash` if you prefer the full Flash tier.)*

### Option B — OpenAI API (Alternative Provider)
1. Create an API key in the [OpenAI Platform](https://platform.openai.com/api-keys).
2. Add to `.env.local`:
```env
AI_PROVIDER=openai
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4o-mini
OPENAI_BASE_URL=https://api.openai.com/v1
```

### Vercel Deployment Variables
Add the same variables under **Vercel Dashboard → Project Settings → Environment Variables** (`AI_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_MODEL`, and optionally `OPENAI_API_KEY`, `OPENAI_MODEL`, `AI_TIMEOUT_MS`), then redeploy.

---

## Local Commands

```bash
npm install        # Install dependencies
npm run dev        # Start development server
npm run typecheck  # TypeScript check
npm test           # Run Vitest unit & integration suites
npm run lint       # Run ESLint
npm run build      # Build production bundle
npm run start      # Run production server on http://localhost:3000
```

---

## API Reference

- **`GET /api/health`** — Returns server health, whether an AI provider is configured, the active provider name/model, and `demoModeAvailable: true`. Never exposes API keys.
- **`POST /api/analyze`** — Accepts `{ request: string, mode?: "ai" | "demo" }`. Runs the full validated pipeline and returns `AnalysisResult` (including `confirmed`, `unclear`, `missing`, `conflicts`, `summary`, `source`, `provider`, `model`, `warnings`).
  - `400` (`INVALID_INPUT`): Empty, whitespace-only, too short (<10 chars), too long (>12,000 chars), or malformed JSON.
  - `429` (`AI_RATE_LIMITED`): Provider rate limit hit.
  - `502` (`AI_UNAVAILABLE` | `AI_INVALID_RESPONSE` | `SCHEMA_VALIDATION_FAILED`): Upstream or schema failure.
  - `503` (`AI_NOT_CONFIGURED`): No API key configured on server.
  - `504` (`AI_TIMEOUT`): Request timed out.

---

## Privacy & Security

- No database or persistent server storage of client requests.
- Full raw client requests are never logged on the server.
- API keys remain strictly server-side (never prefixed with `NEXT_PUBLIC_`).
- `.env` and `.env*.local` are gitignored.
- Security response headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) and `Cache-Control: no-store` on API routes.
- When Server AI Analysis is chosen, the request is transmitted only to the configured external AI provider (Google Gemini or OpenAI). In Deterministic Demo Mode, analysis runs entirely locally.
- React JSX escapes user-generated text automatically (no `dangerouslySetInnerHTML`).
