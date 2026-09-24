# Phase 6 — First Case Study: "This Site" (AI-Powered Digital CV)

**Status:** Implemented (2026-09-24), not yet deployed. Evals against the new content are blocked on the
Supabase project being un-paused (§4.1). Test-stage results in §3.1, implementation notes in §4.1.
**Goal:** publish the digital-CV project on the site itself, at the same depth as the entry just added to
the resume source doc (`project_portfolio 2.md`, "AI-Powered Digital CV"). That means a homepage project
card, a full case-study page, and RAG/chatbot content, so TJ can answer detailed questions about how the
site was built and link visitors to the right section.

---

## 1. What Investigate found

### 1.1 "Personal projects" and "case studies" are two separate layers

| Layer | Where | State today |
|---|---|---|
| Homepage project cards | `cv-ui/src/cv-data.ts` `PROJECTS` (rendered at `cv-ui/src/App.tsx:530-553`) | 1 entry (LangChain RAG Agent), no link field |
| Case-study pages | `cv-ui/src/articles/registry.ts` `articleRegistry` + an article component | Registry empty (`registry.ts:47`), no routes, no article components |

The card is a 2–3 line summary. The case study is where the full depth goes. This plan does both, and
links the card to the case study (the original did the same with `caseStudyUrl` links, see
`reference/santiago-original/App.tsx:1728`).

### 1.2 There's a direct precedent: Santiago's "Self-Healing Chatbot" case study

The original repo had a case study about **this same system** (`src/SelfHealingChatbot.tsx`, 526 lines,
plus `src/chatbot-i18n.ts`, 736 lines). It was deleted in `ff59286` and is recoverable with
`git show bbaaaa0^:src/SelfHealingChatbot.tsx`. Its section structure (genesis → evolution timeline →
architecture → defense → evals → voice → lessons), `heroMetrics`, and stack grid are the template to adapt.
All of its **content** is Santiago's (bilingual `{es, en}`, his metrics: 71 evals, OpenAI Realtime), so
only the structure carries over.

### 1.3 The kept article infrastructure is still Santiago-branded and bilingual

`cv-ui/src/articles/` (2,571 lines) was kept as "generic" in Phase 1, but a real page would render
Santiago's identity:

- `components.tsx:175-247` — `ArticleFooter`: Santiago's name, avatar, bio, LinkedIn/GitHub, a Maven
  affiliate link, and links to `/sobre-mi`, `/about` and `/privacy`, none of which exist here (they would
  404).
- `components.tsx:48,83-111` — `lang?: 'es' | 'en'` props, `MONTHS_ES`, and a default author URL of
  `/sobre-mi` or `/about`.
- `json-ld.ts:67-100` — the `PERSON` and `WEBSITE` JSON-LD are Santiago's (santifer.io, 17 `sameAs` URLs),
  and `Lang = 'es' | 'en'` is used throughout.
- `use-article-seo.ts:30-60` — hardcoded `https://santifer.io/${slug}` canonical URLs and ES/EN hreflang
  alternates.
- `content-types.tsx:1025-1110` — `ScreenshotGrid` defaults to `/jacobo/screenshots` and branches on
  `lang`.

This is the "minor content leak" the roadmap (Phase 1, deferred) said to fix "whenever my first real
case study gets built". CLAUDE.md's single-language rule means these get **de-bilingualized**, not just
re-pointed.

### 1.4 The RAG pipeline already supports articles, with rough edges

- `cv-chat-service/scripts/export-chunks.ts:110-236` — `loadI18nSources()` / `parseI18n()` read any
  registry entry with `ragReady: true`. They find a `*Content` export and chunk `header`, `intro`, `tldr`
  and `heroMetrics`, plus one chunk per `sections.<key>` **that has a matching `sectionLabels` anchor**
  (sections without an anchor are silently dropped, `:199`). The parser already reads single-language
  content directly (`content.header`, not `content.en.header`), so no parser change is needed for
  English-only content.
- **Path gotcha:** `i18nFile` is resolved against `cv-chat-service/` (`resolve(root, article.i18nFile)`,
  `:116`), but the registry lives in `cv-ui`. The value has to be `../cv-ui/src/...`. This is untested; it
  goes in the Test stage.
- **Naming:** `i18nFile` and `format: 'i18n'` are leftovers of the bilingual design. Rename them to
  `contentFile` / `'article'` while touching this code (small change, and keeps CLAUDE.md's no-i18n rule
  honest).
- `cv-chat-service/api/_shared/rag.js:235,250` — `ARTICLE_KEYWORDS` / `ARTICLE_ROUTES` are intentionally
  empty "until case-study articles exist". This is that moment. They drive source-badge filtering and
  keyword-based badges.
- `cv-ui/src/FloatingChat.tsx:709-839` — badges already navigate to `page_path + section_anchor` and read
  titles and section labels from `getPageTitles()` / `getSectionLabels()`. Once the registry entry exists,
  this works with no code change.

### 1.5 Chatbot and voice prompts describe the site in one line

- `cv-chat-service/chatbot-prompt.txt:27`: "This chatbot (TJ) — you're talking to it. RAG-backed, built
  on Claude." The live prompt comes from **Langfuse**, so an edit needs `npm run prompt:sync`.
- `cv-chat-service/api/voice-token.js:159` lists projects for voice. The voice prompt is locked into the
  token server-side, so a redeploy is enough (no sync step).
- `cv-ui/public/llms.txt` has a single "Featured Project" section. It's RAG source #1 (`article_id: home`)
  and is also served to crawlers.

### 1.6 Two production-only traps (same class as Phases 5a and 5b)

1. **A new client-side route returns HTTP 404 in production.** `cv-ui/vercel.json` has no rewrites. Any
   path without a matching file is served by `404.html` with a real 404 status (the Phase 5a fix). `/ops`
   is fine with that because it's `noindex`. A case study **is** meant to be indexed, so it needs an
   explicit `rewrites` entry (`/<slug>` → `/index.html`) or crawlers will drop it. Vite's dev server hides
   this completely.
2. **Publishing a vulnerability before it's fixed in prod.** The portfolio entry describes a fail-open
   voice rate limiter and RLS gaps as found-and-fixed. The roadmap (Phase 5b, "Two deploy steps are
   required and deliberately not done") says `supabase-setup.sql` had **not** been run against live
   Supabase. If that's still true, the case study would advertise a live, unpatched hole. **This is a gate:
   confirm both deploy steps are done before this page ships.**

### 1.7 Defense layers vs. publishing the defense

`PROMPT_FINGERPRINTS` (`rag.js:448-456`) and `containsFingerprint()` scan **model output**. If case-study
text quotes any fingerprint phrase (e.g. "MANDATORY BREVITY", "Voice rules (CRITICAL)"), RAG can retrieve
that chunk, TJ may repeat it, and the fingerprint layer will replace a legitimate answer with
`LEAK_RESPONSE`. The case study must describe the layers without quoting fingerprint phrases, canary
format, or keyword lists (this also avoids handing attackers the bypass list). Santiago's published case
study stayed at the same altitude.

---

## 2. Decisions

**Locked (derived from existing rules, no need to ask):**
- English only, and no `lang` props survive in touched article code (CLAUDE.md).
- Content sensitivity: Apple, SAP BTP and Cloud Foundry are nameable; no internal tool names or ticket
  numbers. This case study is about a personal project, so it's mostly moot, but TJ's persona description
  should still follow the rule.
- The case study states up front that the site is a fork of santifer.io (same honesty call as the
  portfolio entry).
- Content lives in a typed content file (`cv-ui/src/articles/digital-cv-content.ts`, exporting
  `digitalCvContent`), not inline JSX. That's the shape `parseI18n` expects, so the page and RAG read one
  source of truth.

**Confirmed 2026-09-24:**
1. Slug: **`/building-this-site`** (registry `id: 'digital-cv'`).
2. Depth: **the same sections as the portfolio entry** (architecture, RAG, evals/defense, `/ops`, voice,
   security hardening, practice) plus a short "lessons" section.
3. Images: **text + diagrams only for v1** (a `DiagramZoom` architecture SVG). Screenshots of `/ops` can
   come later.

---

## 3. Test stage (scratch work in `process/scratch/phase-6/`)

Each item checks a risky assumption before implementation. If one fails, revise this plan first.

| # | Risk | Scratch test | Pass condition |
|---|---|---|---|
| T1 | `export-chunks.ts` can't import a `cv-ui` content file (path resolution, `tsx` compiling a registry whose `component` lazily imports a `.tsx`) | Temporarily add a stub registry entry + a 2-section stub content file; run `export-chunks.ts` | Stub produces an intro chunk + one chunk per anchored section, with correct `page_path`/`section_anchor`; no import errors |
| T2 | Sections silently dropped for missing anchors (`:199`) | Same stub, with one section deliberately left out of `sectionLabels` | Confirm it's dropped. Implementation adds a warning log so this can't happen silently |
| T3 | Case-study text trips the fingerprint layer | Script: run every string in the draft content through `containsFingerprint()` and a canary-pattern regex | Zero matches |
| T4 | Retrieval: the new article outranks or starves `home` chunks | Embed the stub/draft chunks into a **scratch table** (not the live `documents` table), then run `hybrid_search` for ~10 questions (5 about the site, 5 about Apple work) | Site questions return the article in the top 3; Apple questions still return `home` first |
| T5 | Badge navigation + hash scroll works on a lazily loaded article route | Local browser test (Playwright) with the stub route: click a badge → lands on `/<slug>#section` with highlight | Scroll + highlight fire; no console errors |
| T6 | `vercel.json` rewrite syntax doesn't break the `404.html` fallback for everything else | Validate the JSON shape against Vercel docs. **Real check is post-deploy only:** `curl -sI /<slug>` → 200 and `curl -sI /nope` → 404 | Recorded as a post-deploy verification step (Vite can't show this) |

### 3.1 Results (2026-09-24)

Scripts are in `process/scratch/phase-6/`. Every stub was reverted afterwards (`registry.ts`, `main.tsx`
restored; stub content, page and `scripts/chunks/digital-cv.json` deleted). Nothing was written to live
Supabase or Langfuse.

| # | Result | Finding → plan change |
|---|---|---|
| T1 | ✅ Pass | `i18nFile: '../cv-ui/src/...'` resolves, and `tsx` handles the registry's lazy `.tsx` import (never executed). Stub → `intro` + `metrics` + one chunk per anchored section, correct `page_path` / `section_anchor`. **Unplanned bug found:** the `metrics` chunk came out as `"Evals / Defense layers"` with **the numbers missing**, because `value` is in `EXCLUDE_KEYS` (`export-chunks.ts:57`). That was fine for Santiago's step numbers, wrong for hero metrics. → Implement step 5 now formats `heroMetrics` as `"<value> <label>"` before extraction. |
| T2 | ✅ Confirmed | A section without a `sectionLabels` entry is dropped with no log line. → Warning added (already in step 5). |
| T3 | ✅ Pass | 0 hits across the full portfolio-entry draft (106 lines) and the stub. A negative control proved the check fails when it should (`t3-control.txt`: 2/2 caught). **Content trap:** `cache_control` is itself a fingerprint (`rag.js:451`), and it's the natural phrase for a prompt-caching paragraph. The article must say "prompt caching" and never the API field name. |
| T4 | ✅ Pass, 12/12 | **Method revised:** reproduced the pipeline locally instead of a scratch Supabase table (no production DB writes): `splitChunk` 1000/200 → Haiku contextual summary (same prompt as `ingest-rag.ts`) → `gemini-embedding-2`@768 → `0.7 × cosine`. The omitted `0.3 × ts_rank` term is ≲0.03 and can't flip these margins. Corpus: 9 home + 12 article chunks (portfolio entry as proxy). 5/5 site questions got the article in the top 3. 5/5 work questions got `home` first (Apple: 8/10 of top 10 are home). 2/2 mixed questions got both in the top 10. **Watch item:** the generic "What It Is" / intro chunk makes the top 3 for unrelated questions ("Where did you study?", "What do you do at Apple?"). The reranker and badge filtering should absorb it, but the real intro should be specific (named stack + metrics), not generic prose. Re-run `t4-retrieval-balance.mjs` against the real content file before `rag:sync`. |
| T5 | ✅ Pass, 7/7 | Real app, `/api/chat` mocked with a real-shaped SSE stream. The badge shows "Building This Site · Agentic RAG" from the registry with no `FloatingChat` change. Clicking navigates into the lazy route, lands on `#rag`, and fires `hash-highlight`. Same-page badges scroll in place. A cold deep link to `/building-this-site#rag` lands correctly. Zero console errors. (The first run's highlight "failure" was the test sampling too early; the class lives ~800ms → animationend, so the check now polls.) The route pattern used, `articleRegistry.map(a => lazy(a.component))` in `main.tsx`, is what step 2 implements. |
| T6 | ⏳ Post-deploy by design | `npm run build` passes with the stub route (page split to its own 2.4 kB chunk). The Vercel status-code check can only run after deploy. **Added a pre-deploy guard:** `t6-rewrite-guard.ts` fails when any registry slug lacks a `vercel.json` rewrite. It correctly failed against the stub (exit 1). → Adapted into a real test in step 6. |

**Rename scope confirmed:** `i18nFile` / `'i18n'` / `I18nSource` / `parseI18n` / `loadI18nSources` appear
only in `registry.ts`, `export-chunks.ts` and `ingest-rag.ts:85`. The only rows in live Supabase are
`format: 'markdown'` (`home`), so no data migration is needed.

---

## 4. Implementation

Commit order follows the numbering below. Each step leaves the site working.

1. **Genericize article infra** (`cv-ui/src/articles/`)
   - `ArticleFooter` → Taher's name/avatar (TJ monogram until the headshot lands), `PROFILE` links from
     `cv-data.ts`, no Maven link, no `/about` / `/privacy` links (those routes don't exist).
   - Drop `lang` props, `MONTHS_ES`, and ES branches in `components.tsx`, `content-types.tsx`,
     `json-ld.ts`, `use-article-seo.ts`. Canonical base URL from one constant
     (`https://taherjamali.vercel.app`), no hreflang.
   - `json-ld.ts` `PERSON` / `WEBSITE` → Taher (`PROFILE` + GitHub/LinkedIn `sameAs`).
   - `ScreenshotGrid` default `basePath` → required prop.
2. **Registry + routing**
   - Rename `i18nFile` → `contentFile` in `registry.ts` and the two chat-service scripts
     (`format: 'i18n'` → `'article'`).
   - Add the registry entry (`type: 'case-study'`, `ragReady: true`, `contentFile:
     '../cv-ui/src/articles/digital-cv-content.ts'`, `sectionLabels`, `seoMeta`).
   - `main.tsx`: generate `<Route>`s from `articleRegistry` (lazy `component`).
   - `cv-ui/vercel.json`: add a `rewrites` entry for the slug.
   - `GlobalNav.tsx`: add a minimal "← Home" link on article routes. CLAUDE.md says add nav back only
     "once there's a real second page"; this is it. Draw from
     `reference/santiago-original/GlobalNav.tsx`.
3. **Content + page**
   - `digital-cv-content.ts`: header/kicker/tldr, `heroMetrics` (56 evals · 98% pass · 6 defense layers ·
     2 services), sections adapted from the portfolio entry: `architecture`, `rag`, `evals-defense`, `ops`,
     `voice`, `security`, `practice`, `lessons`. No fingerprint phrases (T3 script re-run as a check).
   - `DigitalCvCaseStudy.tsx`: built from the recovered `SelfHealingChatbot.tsx` structure (ArticleLayout
     → ArticleHeader → MetricsGrid → FloatingToc → sections → ArticleFooter), with a stack grid and one
     architecture diagram.
4. **Homepage card**
   - `ProjectEntry` gets optional `href`. Add the "AI-Powered Digital CV" card to `PROJECTS` (listed first)
     with a "Read the case study →" link. `App.tsx` renders the link when `href` is set.
5. **Chatbot / RAG / voice content**
   - `rag.js`: populate `ARTICLE_KEYWORDS` / `ARTICLE_ROUTES` for the new article.
   - `export-chunks.ts`: warn when a section is dropped for a missing anchor (T2); format `heroMetrics`
     as `"<value> <label>"` so metric numbers survive `EXCLUDE_KEYS` (T1); update the stale "none yet"
     comments.
   - `chatbot-prompt.txt:27`: expand to a 2–3 line description + "use the tool for details". Keep
     `PROMPT_FINGERPRINTS` in sync if any fingerprinted phrase changes.
   - `voice-token.js:159`: add the project line.
   - `llms.txt`: add the project under "Featured Projects" (and rename the heading to plural).
6. **Evals**
   - Add 2–3 `factual`/`rag` cases ("How was this site built?", "What does the voice mode run on?",
     "How many evals does this chatbot have?") asserting retrieval from the new `article_id` and a correct
     source badge. `source-badges.json` gets its first multi-article disambiguation case: an Apple question
     must **not** badge the case study.
   - Adapt the scratch scripts into tests: T3 → article content never contains a fingerprint phrase or
     canary marker; T1/T2 → every content section has an anchor and metrics keep their numbers; T6 →
     every registry slug has a `vercel.json` rewrite. T4 stays a manually run script (it costs API calls),
     run before each `rag:sync` that adds an article.
7. **Docs**: CLAUDE.md ("no case studies exist yet" statements in the `registry.ts`, `rag.js` and evals
   paragraphs), README project structure. (The roadmap is *not* updated: per 2026-09-24 decision it covers
   only the Phase 1–5b adaptation.)

### 4.1 Implementation notes (2026-09-24)

**Where the build departed from the plan:**
- **Page components moved out of the registry** into `cv-ui/src/articles/pages.ts`. Step 2 put a lazy
  `component: () => import('../DigitalCvCaseStudy.tsx')` in `registry.ts`, as the original did. That made
  `cv-chat-service`'s typecheck follow the import into `cv-ui`'s JSX/DOM code (it imports the registry for RAG).
  Enabling JSX there pulled in ~60 DOM-type errors instead, so the registry is now pure data and `main.tsx`
  maps id → page, throwing at startup if an article has no page. CLAUDE.md records the rule.
- **Latent `santifer.io` canonical bug fixed.** `useHomeSeo` (homepage) set `link[rel=canonical]` to
  `https://santifer.io/` whenever the tag existed. `index.html` has none, so it was a no-op until an article
  page created one. Now every canonical/OG/JSON-LD URL derives from `SITE_URL` in `cv-data.ts`.
- **Homepage JSON-LD is restored on leaving an article.** The original removed `index.html`'s static JSON-LD
  permanently on article mount (it relied on prerendered pages). `useArticleSeo` now puts it back on unmount.
- **Screenshot/Audio components de-bilingualized too** (`ScreenshotGrid` lost its ES→EN hover overlay and
  `/jacobo/screenshots` default; `AudioPlayer` lost `transcriptOriginal`). Not used by this page, but they
  branched on `lang`, which no longer exists anywhere in `articles/`.
- **New asset:** `public/headshot-sm.webp` (96 px, 2.5 KB, + PNG). The only existing headshot is 1.4 MB.
- **Content correction during writing:** a draft "lesson" counted the CSP change as a shipped bug. It was a
  change caught before it broke, so the text says so.

**Results:**
- `npm run test:articles` (new, `node:test`): 7/7. Negative control: injecting `cache_control` into the
  content, dropping a `sectionLabels` entry and deleting the rewrite failed exactly those 3 tests.
- T4 retrieval balance re-run on the **real** exported chunks (10 home + 18 article): 12/12. The intro chunk
  no longer reaches the top 3 for "What do you do at Apple?".
- Browser walkthrough (`process/scratch/phase-6/impl-walkthrough.mjs`): 20/20. Card link → article,
  canonical/OG/title/JSON-LD on both routes and after navigating back, chat badge → `#voice`, breadcrumb,
  9 section headings + TOC, diagram present, phone width (no horizontal scroll, breadcrumb clears the TOC
  button), zero console errors. Visual review of both themes and phone layout is being done by hand.
- Typecheck: `cv-ui` clean. `cv-chat-service` has no errors in touched files (46 pre-existing lines of `tsc`
  output, down from 54 on `HEAD`). Lint: no new findings in any touched file (per-file before/after
  comparison against `HEAD`).

**Blocked — evals:** the full suite ran 50/62, but the Supabase project is **paused** (its hostname returns
NXDOMAIN), so every retrieval failed: the 6 new `digital-cv` cases, 5/6 voice cases and a few `home`
retrieval cases fell back to prompt-only answers. That run says nothing about this change. Re-run after the
project is restored, then regenerate the `/ops` Evals snapshot (`npx tsx scripts/embed-evals.ts`). Note: the
live chatbot's RAG has been degraded for as long as the project has been paused, not just locally.

**Found, deliberately out of scope:**
- `npm run lint` fails on `main` (23 errors in untouched files).
- `cv-ui`'s `validate-llms-txt` script is Santiago's and fails on `HEAD` (checks for his project names).
- `PROMPT_FINGERPRINTS` has one stale entry (`'maximum 150 words per response'`) that no longer appears in
  the prompt. Harmless but inert.
- Santiago asset folders remain in `cv-ui/public/` (`jacobo/`, `pseo/`, `press-logos/`, `logos/`,
  `career-ops-logo.*`, `zinkee-logo.*`, `bmc-logo.svg`), plus the `bmc` CTA variant in `FloatingToc`.

## 5. Verification

- `npm run lint`, `npm run build` (both workspaces), `tsc --noEmit`.
- `npm run evals --workspace=cv-chat-service` against the local adapter: all existing cases still pass,
  plus the new ones. Regenerate the `/ops` Evals snapshot (`npx tsx scripts/embed-evals.ts`).
- Playwright walkthrough: homepage card → case study → TOC → ask TJ "how was this site built?" → badge →
  lands on the right section. Zero console errors. Light and dark themes.

## 6. Deploy order (manual — outward-facing, you run these)

The order matters. RAG badges must never point at a page that doesn't exist yet, and the text bot
shouldn't advertise the case study before it's live.

0. **Gate:** confirm the Phase 5b deploy steps are done (`supabase-setup.sql` applied to live Supabase,
   `prompt:sync` run). Otherwise the case study describes a live, unpatched hole.
1. Deploy `cv-ui` + `cv-chat-service`.
2. Post-deploy: `curl -sI https://taherjamali.vercel.app/<slug>` → **200**, and a random path → **404**
   (T6).
3. `npm run rag:sync --workspace=cv-chat-service` (writes the new chunks to live Supabase).
4. `npm run prompt:sync --workspace=cv-chat-service` (publishes the updated text prompt to Langfuse).
5. Smoke test on prod: ask TJ about the site by text and by voice; check the badge link.

## 7. Risks

- **Retrieval balance (T4):** a long, detailed article could crowd `home` chunks out of the top-k for
  generic questions. Mitigation: T4 measures this before implementation. If it fails, tune
  `keyword_weight` or keep article sections tighter.
- **Infra genericization is the biggest diff.** `content-types.tsx` is 1,529 lines, most of it unused by
  this page. Only de-bilingualize what the page and shared types actually touch. Anything unused and still
  Santiago-specific gets listed for a later sweep, not refactored speculatively.
- **Publishing defense detail** is a deliberate trade-off (same as the original). Keep it at the
  "what layers exist and why" altitude.
