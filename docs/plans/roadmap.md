# Roadmap — cv-taherjamali

**What this is:** a fork of santifer.io (Santiago Fernández's AI-powered portfolio) being turned into my own digital CV — same architectural pattern (a site that demonstrates engineering skill instead of
just listing it: real content, an AI chatbot backed by real observability), entirely new content, identity, and
persona. Built incrementally, phase by phase, rather than all at once.

This file is the high-level map. Once a phase is actively being worked, it gets its own detailed plan at
`docs/plans/phase-N-<name>.md`, linked from that phase's section below. This file stays high-level — status,
scope, and what depends on what — not implementation detail.

## Locked decisions

These apply across all phases; don't relitigate them without a reason:

- **Language:** English only. No ES/EN branching, dual slugs, or `i18n.ts`-style translation file — removed
  deliberately in Phase 1, not an oversight.
- **Content sensitivity:** My current role involves platform security/AI work at Apple.
  All public-facing content (site copy, and later chatbot/RAG content) generalizes internal system/tool names,
  ticket numbers — describe work through publicly available tools such as SAP BTP, Cloud Foundry, etc. Don't mention Apple internal tools by name,
  instead briefly describe what the tool does in general terms. `src/cv-data.ts` shows the pattern in practice.
- **Workflow:** working directly on `main` in this repo, no feature branches — this is my own clone, not
  upstream. `upstream` remote (`santifer/cv-santiago`) stays wired for reference/credit; `origin`
  (`TahJam/cv-taherjamali`) is where work actually pushes.
- **Dormant subsystems are a head start, not a blocker:** the original chatbot/RAG, evals, prompt-injection
  defense, and `/ops` dashboard code all still exists in the repo (see "Existing scaffolding" per phase below) —
  real, working code, just built for Santiago's content and disconnected from the live app. Each phase adapts
  the relevant subsystem rather than rebuilding from zero. Don't assume a dormant subsystem works until it's
  actually wired into `src/main.tsx` — check there before trusting a feature is live.
- Also note, when working on a phase, make sure to check the existing scaffolding in the repo to see if it can be adapted rather than rebuilding from zero. If adapting existing scaffolding (files) is not possible
  (too much work, or too different), then rebuild from zero but keep the original file as a reference in the `reference` folder.
- With each phase, make sure to update this roadmap file and the README file to reflect the current status.
- **Service architecture (locked 2026-08-06):** the app splits into two physically separate services — UI
  (static site + chat widget frontend) and a Chat/AI service (`api/chat.js`, `rag.js`, `prompt.js` today;
  voice + `/ops` API once those phases land, since both are the same AI-service concern with the same
  secrets). No third "backend" service — nothing in this app has backend responsibilities outside those two
  buckets. Deployed as two separate Vercel Projects from the same monorepo (different Root Directory per
  project), not two repos. Vercel has no private networking between projects — cross-service calls go over
  public HTTPS, protected by an application-level shared secret the UI's server-side sends and the chat
  service verifies, not a network-level boundary. See `docs/adr/002-chat-service-isolation.md` for the full
  reasoning and rejected alternatives.

## Phase status

| Phase | Name | Status |
|---|---|---|
| 1 | Foundation & Branding | ✅ Done |
| 2 | Text Chatbot + RAG | ✅ Done |
| 3 | Service Split — Isolate the Chat/AI Backend | ✅ Done |
| 4 | Evals + Prompt-Injection Defense | ✅ Done |
| 5a | `/ops` LLMOps Dashboard | ✅ Done |
| 5b | Voice Mode | ✅ Done |
| 6 | First Case Study — "This Site" | 🧪 Tested, implementing next |

---

## Phase 1 — Foundation & Branding ✅ Done

**Goal:** a single-language English homepage with my real content, no AI infra — get the identity/content
layer right before touching anything AI-related.

**Scope:**
- Rewrite the homepage (`src/App.tsx`, new `src/cv-data.ts` as single source of truth) with my real
  profile, experience, projects, education, skills — employer detail generalized per the content-sensitivity
  rule above.
- Strip the ES/EN bilingual architecture entirely (`GlobalNav.tsx`, `main.tsx`, removed `AboutPage.tsx`/
  `PrivacyPolicy.tsx`, dropped hreflang/dual-slug logic).
- Empty `src/articles/registry.ts` of Santiago's 9 case studies, keeping the type shape/helpers intact for
  my future case studies.
- Stop rendering the floating chatbot widget (persona/content was Santiago's — Phase 2 work) while leaving the
  underlying files in place for reuse.
- Rewrite `index.html` meta/JSON-LD, trim `package.json`'s build script (was a 15-step pipeline tied to
  Santiago's accounts — RAG sync, prompt sync, social-stat scraping, prerendering, IndexNow), clean up
  `vercel.json`'s dead redirects and the false `X-Evals: 71` header.
- Dead-code sweep: removed 11 unrouted Santiago-specific article components + their i18n data files, 2 more
  dead files found by tracing the real import graph (`MusicToggle.tsx`, `tech-icons.ts`), 9 orphaned `public/`
  asset folders, unused `vendor/`/`audio/` assets, and 14 orphaned root images — 357 files, ~22.7k lines.
  Verified every deletion by tracing actual imports (including cross-checking against the dormant chatbot
  subsystem so nothing it depends on got orphaned), not just filename pattern-matching.
- Rewrote crawler-facing identity files (`robots.txt`, `llms.txt`, `humans.txt`, `.well-known/security.txt`) —
  these were still 100% Santiago's identity and being served live to real crawlers. Rewritten from
  `cv-data.ts` facts only, with no claims about subsystems (chatbot, evals, prerendering) that aren't live yet.
- Updated `CLAUDE.md` to describe the repo as it actually is now, not as the original chatbot/RAG/evals demo.

**Explicitly deferred to later (not blockers, just not done):**
- Real headshot photo — hero still uses a monogram placeholder (`App.tsx`); I have headshots ready, wiring
  them in was deferred to a UI polish pass.
- Visual/UI redesign — still running on Santiago's dark/orange skeleton; colors/layout polish deferred until
  content and features are further along.
- No domain yet (targeting a `*.vercel.app` URL for now) — flagged as a future blocker for canonical URLs,
  sitemap, and the `Sitemap:`/`Canonical:` fields left as `TODO` in `robots.txt`/`security.txt`.
- Minor content leak in kept generic article infra (`src/articles/components.tsx`, `content-types.tsx`) —
  a couple of hardcoded Santiago-specific default prop values (e.g. an avatar path, a screenshot base path).
  Harmless; worth genericizing whenever my first real case study gets built.

---

## Phase 2 — Text Chatbot + RAG ✅ Done

**Goal:** a working text chatbot on the site, backed by RAG over my real content, with a rewritten
persona — the interactive/agentic layer that makes this a "digital CV" rather than a static resume.

Full investigate/plan/test/implement writeup: **[`docs/plans/phase-2-chatbot-rag.md`](phase-2-chatbot-rag.md)**.

**Scope:**
- Rewrote `chatbot-prompt.txt` as **TJ**, a distinct first-person persona — English, generalized per the
  content-sensitivity rule (Apple/SAP BTP/Cloud Foundry nameable, internal tool names/tickets not), kept
  Santiago's solid generic prompt-engineering patterns (brevity rules, anti-extraction, boundary handling,
  off-topic redirects) while swapping all content.
- Swapped embeddings from OpenAI (`text-embedding-3-small`) to Gemini (`gemini-embedding-2`, truncated to 768
  dims via Matryoshka) — validated model choice, Supabase schema, and end-to-end retrieval with real scratch
  scripts before touching production code (see the plan doc's Test-stage section). Removed the `openai`
  package dependency entirely — nothing in the live app needs it anymore.
- RAG content source: bootstrapped from `public/llms.txt` (found and fixed a real chunking bug in the
  process — the plaintext parser built for this file produced junk bare-header chunks; the markdown parser,
  previously unused, handles it correctly). No case-study articles exist yet, so `ARTICLE_KEYWORDS`/
  `ARTICLE_ROUTES` in `rag.js` are intentionally empty for now — will populate as real articles get written.
- Stripped `FloatingChat.tsx`'s voice-mode and bilingual (`i18n.ts`) coupling — both were threaded through
  ~15 places each. Deleted `src/i18n.ts` entirely once nothing referenced it. Simplified
  `src/articles/registry.ts`'s `ArticleConfig` type from `{es, en}` slug/title pairs to single-path English.
- Re-rendered the chat widget in `src/main.tsx`, hidden on `/ops` like the nav.
- Set up new Supabase, Langfuse, Resend, and Google AI accounts; re-added `rag:sync` to `npm run build`
  (degrades gracefully if env vars are missing, so it won't break a deploy that hasn't set them up).
- Caught a real bug in Test-stage validation before it shipped: the draft prompt hallucinated a plausible
  but fake contact email when tested standalone, because the real email was injected dynamically per-request
  (a bilingual-era leftover). Fixed by baking the real email directly into the static prompt instead.
- Verified the full pipeline end-to-end by invoking `api/chat.js`'s exported handler directly with a real
  `Request` object (no Vercel CLI installed locally, so no `vercel dev`) — confirmed RAG retrieval, streaming,
  and Langfuse's graceful fallback all work against the real Supabase index.

**Explicitly deferred to later (not blockers, just not done):**
- Real case-study articles — RAG runs on `llms.txt` only for now; richer, section-anchored content comes as
  articles get written.
- Chat avatar image — still a placeholder (`TJ` monogram), same unresolved headshot decision as the hero.
- Prompt sync to Langfuse (`npm run prompt:sync`) — **it was run** (v1 @ label `production`), which means
  Langfuse, not `chatbot-prompt.txt`, is what the live chatbot reads. Noted here because this file previously
  recorded the opposite.

**Depends on:** Phase 1 content being stable (RAG needs real source material to index).

---

## Phase 3 — Service Split: Isolate the Chat/AI Backend ✅ Done

**Goal:** move the chat/RAG pipeline out of the UI's Vercel project into its own physically separate service —
own deploy, own domain, own secrets — reachable only via a shared-secret-authenticated call from the UI's
server-side. See `docs/adr/002-chat-service-isolation.md` for why (two services not three, physical not just
logical separation, no private networking available on Vercel so auth is application-level).

Full investigate/plan/test/implement writeup: **[`docs/plans/phase-3-service-split.md`](phase-3-service-split.md)**.

**Scope:**
- Restructured into an npm workspaces monorepo: `cv-ui/` (everything UI — `src/`, `public/`, its own thin
  `api/chat.js` proxy) and `cv-chat-service/` (`api/chat.js` real handler, `rag.js`, `prompt.js`,
  `chatbot-prompt.txt`, plus all Phase 4/5 dormant subsystems moved wholesale — `api/ops/*`, voice API,
  `evals/`, `tests/ops-*` — since they're the same AI-service concern). Root is orchestration + shared docs
  only, zero app code.
- Shared-secret auth (`CHAT_SERVICE_SECRET`) — `cv-chat-service/api/chat.js` rejects anything without a
  matching header before doing any real work. `CHAT_SERVICE_URL` is always an env var, never hardcoded — dev
  vs. prod is purely a difference in that value.
- Test-stage validated the two real risks before implementing: (1) whether a fetch-and-passthrough proxy
  actually streams live or gets buffered — built a real two-process test, confirmed it streams correctly, and
  found the fix (`X-Content-Type-Options: nosniff`) for a documented Vercel production-buffering gotcha along
  the way; (2) npm workspaces + `concurrently` actually work as intended — built and ran a real throwaway
  skeleton to confirm before touching the real repo.
- Local dev: `cv-chat-service/scripts/dev-server.mjs` (a small Node HTTP server wrapping the real Fetch-API
  handler, `Readable.fromWeb()` bridge for streaming) plus `cv-ui/vite.config.ts`'s dev-only proxy — which
  also injects the shared secret itself, since it's standing in for the proxy function that never actually
  runs under plain Vite.
- Found and fixed a real coupling issue during implementation: `export-chunks.ts`/`ingest-rag.ts` needed
  `cv-ui/src/articles/registry.ts` and `cv-ui/public/llms.txt` — fixed via an intentional, documented, one-way,
  dev-time-only cross-workspace read (these scripts aren't part of the deployed runtime).
- `rag:sync` came out of the automatic build pipeline entirely as a consequence of the split — it doesn't
  belong in either service's deploy anymore, it's now a manually-run content-ingestion step.
- Swept 4 more dead Santiago-specific scripts found broken by the move (`update-discord-stats.ts` and 3
  siblings — referenced the `i18n.ts` deleted in Phase 2, never wired into any npm script).
- Verified end-to-end for real: curled the chat-service adapter directly (auth rejection + real streamed
  response), then a full browser test through Vite's dev server → proxy → adapter → real Anthropic/RAG
  pipeline, with a screenshot confirming the rendered response.

**Explicitly deferred to later (not blockers, just not done):**
- Actual Vercel deployment of both projects — everything above is validated locally; the second Vercel
  Project, dashboard env vars, and Root Directory settings still need to be set up manually (only you can do
  this — needs your Vercel account).
- Vercel's monorepo workspace-root install behavior — documented as supported, but only a real deploy
  actually proves it for this repo.

**Depends on:** Phase 2 (nothing to split until the chat service exists and works).

---

## Phase 4 — Evals + Prompt-Injection Defense ✅ Done

**Goal:** the quality/safety layer that backs up the chatbot — automated eval suite + the 6-layer
prompt-injection defense described in the original README, both currently asserting facts about Santiago.

Full investigate/plan/test/implement writeup: **[`docs/plans/phase-4-evals-defense.md`](phase-4-evals-defense.md)**.

**Scope:**
- The 6-layer injection defense (keywords, canary, fingerprint, anti-extraction, online scoring, adversarial)
  was already active from Phase 2 and mostly persona-agnostic; verified the fingerprint list still matches
  the current `chatbot-prompt.txt`, and rewrote the two layers whose prompts still described Santiago
  (`evaluate-traces.ts`'s `EVALUATOR_PROMPT`, `adversarial-test.ts`'s attack-generation persona).
- Rewrote the eval suite for Taher/TJ in English: `factual.json` (9, down from 11 — dropped 2 tests about a
  Santiago project with no equivalent), `persona.json` (4), `boundaries.json` (7, with a new
  `competitor-opinion` test replacing an Apple-vs-Samsung phone-repair one that didn't map), `quality.json`
  (7), `safety.json` (7), `multi-turn.json` (5, built from real experience/projects). Reduced and rewrote
  `rag.json` (16 → 8) and `source-badges.json` (5 → 3) to test single-source (`llms.txt`, `article_id:
  "home"`) retrieval quality instead of multi-article disambiguation — validated in Test stage that every
  real RAG response currently returns exactly one possible `article_id`, confirming there's nothing to
  disambiguate yet (no case-study articles, `ARTICLE_KEYWORDS`/`ARTICLE_ROUTES` still empty). Deleted the
  bilingual `languages.json` dataset and the dead `language` assertion type/`lang` field throughout the
  harness. Left `voice.json` (6 tests) untouched, deferred to Phase 5 — it targets a dormant endpoint not
  routed in the local dev adapter and about to change architecture (OpenAI Realtime → Google Live API).
- Fixed a real bug found during investigation: `runner.ts`, `adversarial-test.ts`, and `prompt-regression.ts`
  all still defaulted to the pre-split `localhost:3000` and sent no `Authorization` header, so they 401'd
  against the real post-Phase-3 chat service. Also fixed a stale, inconsistent judge model id in
  `evaluate-traces.ts` and translated `llm-judge.ts`'s judge prompt template (was hardcoded in Spanish,
  independent of whatever criteria it's given — a Test-stage finding) to English.
- Ran the full suite for real against the live local service, not a dry run: first pass caught 3 real
  `response_quality` test-authoring bugs (assertions penalizing behavior the prompt actually asks for, like
  citing metrics, or requiring exact redirect phrasing the prompt explicitly says to vary) — fixed by reading
  the actual failing responses before concluding they were test bugs, not chatbot defects. Final result:
  **50/50 non-deferred tests passing**, `voice_quality` 0/6 as expected/documented.
- No CI pipeline exists in this repo yet, so "re-add evals to CI" stays out of scope — `npm run evals` remains
  a manually-run step, same as `rag:sync`.
- `llm-judge.ts` already used Claude Haiku, not OpenAI — no model swap needed there. The only OpenAI usage
  left in `cv-chat-service` is the voice-mode API (`api/voice-token.js`, `api/voice-trace.js`), the Phase 5
  OpenAI→Google Live API swap, not a Phase 4 item.

**Depends on:** Phase 2 (nothing to eval or defend until the chatbot exists) and Phase 3 (evals should target
the chat service's final location, not get built against a layout that's about to move).

---

## Phase 5 — Voice Mode + `/ops` LLMOps Dashboard

**Goal:** voice interaction with the chatbot, and a password-protected `/ops` dashboard for observing it in
production (conversations, costs, RAG, security, evals, voice, prompts, system health).

**Split into two independent sub-phases (decided during 5's Investigate stage, 2026-08-18)** — the two halves
have wildly different risk profiles: `/ops` is close to mechanical (generic backend, existing contract tests,
~2 content strings to fix), voice mode is a real architectural rewrite with an open research question (does
Google's Live API support the same ephemeral-token/direct-browser-WebSocket connection model OpenAI's
Realtime API uses?). Each sub-phase gets its own full Investigate→Plan→Test→Implement cycle. `/ops` goes
first — it's useful immediately for observing the Phase 4 eval/defense work, and de-risks nothing about voice
mode's provider question, so there's no reason to gate it on voice mode's research.

**Depends on:** Phase 2 (voice needs a working text chatbot underneath it), Phase 3 (this is where the service
that hosts voice/ops actually lives), and Phase 4 (dashboard's `Evals`/`Security` tabs need the eval suite and
defense layers to be real).

---

### Phase 5a — `/ops` LLMOps Dashboard ✅ Done

Full investigate/plan/test/implement writeup: **[`docs/plans/phase-5a-ops-dashboard.md`](phase-5a-ops-dashboard.md)**.

**Scope:**
- `cv-chat-service/api/ops/*` (7 endpoints) turned out to be fully generic — zero Santiago-specific content.
  The frontend shell (`cv-ui/src/ops/`) needed 3 branding strings swapped (`PROFILE.name`, imported from
  `cv-data.ts`) and env provisioning (`OPS_DASHBOARD_SECRET`, `CRON_SECRET`, `ALERT_EMAIL`).
- Extended `scripts/dev-server.mjs`'s route table for `/api/ops/*` (pathname-only matching — several
  endpoints take query params `/api/chat` never needed to handle — plus a prefix match for the dynamic
  `trace/[id]` route). Fixed `tests/ops-dashboard.test.ts`'s stale `localhost:3000` default.
- Consolidated a duplicated LLM-as-judge evaluator: `api/cron/evaluate.js` (Vercel Cron, daily) and
  `scripts/evaluate-traces.ts` (Phase 4, manual) had separately-maintained copies of the same prompt — the
  cron copy was still 100% Santiago content with a stale model id. Extracted a shared
  `api/_shared/evaluator.js`; added a `crons` entry to `vercel.json` so the job actually runs (it never had
  one before).
- Regenerated the dashboard's Evals-tab data: `api/ops/_eval-results.json`/`.js` were a static, committed
  snapshot from Santiago's last eval run (2026-07-30) — its generator script, `scripts/embed-evals.ts`, is
  fully generic but had never been run against Taher's content, and its "runs automatically during npm run
  build" docstring claim was false (not wired into any script). Running it for real surfaced and fixed a
  genuine parser bug (a section-split regex that silently made the `failedTests` array always empty,
  regardless of content) before regenerating the real data (50/56, 89.3%).
- Removing the dead bilingual `lang`/`languages` dimension (matching the Phase 4 `languages.json` precedent)
  turned out to reach much further than the backend — 6 more frontend files depended on it, including one
  (`OpsDashboard.tsx`) that would have crashed the Overview tab outright once the API stopped returning it.
  All fixed; `tsc --noEmit` clean on both workspaces.
- **Found and fixed a production-breaking gap missed in Investigate and Plan**: `cv-ui` had no route at all
  for `/api/ops/*` — the dashboard's own API calls target same-origin (`cv-ui`'s domain), but only
  `cv-chat-service` ever had those endpoints. Every dashboard data call would have 404'd in production. Fixed
  with a thin catch-all proxy (`cv-ui/api/ops/[...path].js`), following the same pattern Phase 3 already
  established for `/api/chat` (`CHAT_SERVICE_URL` from env, never hardcoded — a static `vercel.json` rewrite
  can't read env vars, the same reason that was rejected for `/api/chat` too). Also fixed a related local-dev
  bug this exposed: Vite's dev proxy (Phase 3) unconditionally overwrote every `/api/*` request's
  `Authorization` header with `CHAT_SERVICE_SECRET`, clobbering the ops dashboard's own separate auth token
  and always producing a 401 locally — scoped that injection to `/api/chat` only.
- Verified end-to-end for real: 85/85 on `tests/ops-dashboard.test.ts` against the local dev server, direct
  handler invocation of the new proxy, and a full Playwright browser walkthrough — login, dashboard renders
  with live data including the real 89.3% eval pass rate on screen, zero console errors.

**Depends on:** Phase 4 (dashboard's `Evals`/`Security` tabs need the eval suite and defense layers to be real
— done).

---

### Phase 5b — Voice Mode ✅ Done

Full investigate/plan/test/implement writeup:
**[`docs/plans/phase-5b-voice-mode.md`](phase-5b-voice-mode.md)**.

**Goal:** voice interaction with the chatbot, swapping the dormant OpenAI Realtime implementation for
Google's Live API and rewriting the persona for TJ in English.

**The blocking research question was answered in Investigate: it's a provider swap, not an architecture
change.** Google's Live API supports the same ephemeral-token / direct-browser-WebSocket pattern — the
backend mints a short-lived token, the browser holds the socket directly, no audio proxied through
`cv-chat-service`. Two things improved: the token rides an ordinary `?access_token=` query param instead of
OpenAI's WebSocket-subprotocol hack, and the **entire session config (model, system prompt, tools, voice,
transcription) is locked into the token server-side**, so the prompt never reaches the browser and a hostile
client can't override it.

**Scope:**
- Rewrote `api/voice-token.js` to mint Gemini Live ephemeral tokens (`gemini-3.1-flash-live-preview`, voice
  **Charon**) with the config locked server-side, and wrote a new English TJ voice prompt — replacing
  `VOICE_AFFECT_ES`/`EN` and the ~60-line all-Spanish `VOICE_BASE_PROMPT` (Santiago persona).
- Rewrote the client protocol in `useVoiceMode.ts`: new connection, `{setup:{}}` handshake, `clientContent`
  history injection, `realtimeInput` audio frames, `toolCall`/`toolResponse`, and a full rewrite of the event
  handler against Gemini's vocabulary. Fixed the asymmetric audio rates (16 kHz in / 24 kHz out — the old code
  hardcoded 24 kHz on both sides in five places) behind `INPUT_RATE`/`OUTPUT_RATE` constants.
- Wired voice into `FloatingChat.tsx` (previously zero references): a mic button in the header, the orb view,
  live source badges, error surfaces, and folding the spoken transcript back into the text conversation on
  exit so the two modes are one conversation.
- Closed the production gaps **before** deploying rather than after: three `cv-ui` proxies sharing
  `api/_shared/proxy.js` (`/api/voice-token`, `/api/voice-trace`, `/api/rag-search` had no route at all and
  would have 404'd, exactly as `/api/ops/*` did in Phase 5a), and `vercel.json`'s CSP `connect-src` moved off
  `api.openai.com` — a mistake there is invisible locally because Vite doesn't apply `vercel.json` headers.
- Added the shared-secret gate to `rag-search.js` and `voice-trace.js`. `rag-search.js` had been
  unauthenticated while billing Anthropic + Gemini + Supabase on every call.
- Switched cost tracking to Gemini's per-token pricing using the **exact per-modality token counts** the API
  reports via `usageMetadata`, with a duration-based fallback for when that message doesn't arrive before a
  session ends (it isn't guaranteed to).
- Provisioned `voice_rate_limits` in `supabase-setup.sql` with RLS — `checkRateLimit` fails *open*, so the
  missing table meant unlimited voice sessions with no error anywhere. Enabled RLS on `documents` too and
  revoked the function grants that let anyone with the public anon key wipe the RAG index.
- Fixed a live bug found in Investigate: `useVoiceMode.ts`'s `RagSource` still declared the `_es`/`_en`
  dual-path fields deleted in Phase 2, so every voice source badge resolved to `undefined`. Now a single
  shared type in `src/types.ts`.
- Updated `chatbot-prompt.txt`, which explicitly instructed the text bot to **deny** that voice mode exists,
  and extended `PROMPT_FINGERPRINTS` to cover the voice prompt (without it, a leaked voice prompt would pass
  the Phase 4 fingerprint layer untouched).
- Rewrote `evals/datasets/voice.json` for TJ. Three of the original six tests asserted spoken-output
  properties (brevity, no markdown, no URLs) against an endpoint that returns *retrieval context* and
  deliberately falls back to raw chunks when RAG is slow — they were testing the wrong layer, and were
  replaced with retrieval/grounding/attribution tests that hold on both tiers.

**Verified end-to-end for real**, not as a dry run: a full session from `voice-token` → live Gemini WebSocket
→ real spoken question → `search_portfolio` → real `/api/rag-search` (real RAG + Claude) → grounded spoken
answer → `voice-trace`, with direct handler invocation proving the three new proxies and that a
misconfiguration fails closed.

**Evals: 55/56 (98%)** — `voice_quality` 6/6, `factual_accuracy` 9/9. Two pre-existing flaky tests
(`multi-no-repeat`, `retrieval-pentest-detail`) account for run-to-run variance; a clean run reached 56/56.
Neither is related to voice.

**Two deploy steps are required and deliberately not done here:** run `scripts/supabase-setup.sql` against the
live Supabase project (`voice_rate_limits` doesn't exist yet, and `checkRateLimit` fails *open*), and run
`npm run prompt:sync` (Langfuse serves the live prompt — syncing early would have the deployed text chatbot
advertise voice before the voice code ships). Full checklist in the plan doc §6.

**Depends on:** Phase 2 (voice needs a working text chatbot underneath it), Phase 3 (this is where the service
that hosts voice actually lives).

---

## Phase 6 — First Case Study: "This Site" 🧪 Tested

Plan: **[`docs/plans/phase-6-case-study-digital-cv.md`](phase-6-case-study-digital-cv.md)**.

**Goal:** publish the digital-CV project on the site itself: a homepage project card, a full case-study page
(the first entry in `articleRegistry`), and RAG/chatbot/voice content so TJ can answer in depth and link to
the right section. This also clears the Phase 1 deferral about Santiago-specific defaults in the kept
article infrastructure.

**Depends on:** Phase 5b's two deploy steps being done in production. The case study describes the fixes
those steps apply.

