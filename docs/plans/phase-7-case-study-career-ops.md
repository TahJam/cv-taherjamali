# Phase 7 — Second Case Study: Career-Ops Fork

**Status:** Implemented (2026-09-29), not yet deployed. Test results are in §3.1 and implementation notes in
§4.2. The new `career-ops` source evals can only pass after `rag:sync` (§6).
**Goal:** add the Career-Ops fork (`github.com/TahJam/career-ops-tj`, the newest entry in the resume source
doc `project_portfolio 2.md`) to the site at the same depth as the first case study: a homepage card, a
case-study page, RAG/chatbot/voice content, and evals.

---

## 1. What Investigate found

### 1.1 What's new in the source doc

Diffing `project_portfolio 2.md` against the repo-root `project_portfolio.md` shows two new personal
projects. "AI-Powered Digital CV" is already on the site (Phase 6). The new one is **Career-Ops Fork —
Personalized AI Job-Search Pipeline**: a fork of an open-source, Claude Code-driven job-search CLI
(originally `santifer/career-ops`, now `career-ops-hq/career-ops`, MIT). It's the same author as the
portfolio this site was forked from. The source doc is explicit that Taher did **not** author career-ops
itself; the work is his changes to the fork:
- a Google Sheets sync plugin
- two silent data-loss bugs found and fixed
- the updater rearchitected from file checkout to git merge
- token-cost and batch-reliability work
- CV template ports

The fork is public on GitHub (`gh repo view` → `PUBLIC`, `isFork: true`).

### 1.2 Adding a case study is now a documented, mostly-content change

Phase 6 built the infra, and CLAUDE.md lists the touch points in order:
1. a content file exporting `*Content` with `sections.<key>`
2. a page component
3. the `registry.ts` entry
4. `pages.ts`
5. the `vercel.json` rewrite
6. `ARTICLE_KEYWORDS` / `ARTICLE_ROUTES` in `rag.js`
7. a `PROJECTS` card `href`

`main.tsx` already generates routes from the registry. `FloatingChat` badges read titles and labels from
the registry. `tests/article-content.test.ts` already enforces, for every `ragReady` article:
- no fingerprint or canary text
- every section anchored
- metric values kept
- a rewrite for the slug
- badge keywords present and lowercase

So Phase 6's T1/T2/T3/T5/T6 risks are covered by existing tests or were already proven. They don't need
re-testing.

### 1.3 Badge-keyword collision (new risk, specific to this project)

`rag.js:236-241`, `ARTICLE_KEYWORDS['digital-cv']`, includes **`'santifer'`** and **`'forked'`**. Any
Career-Ops answer will naturally say both ("I forked career-ops, originally santifer/career-ops…").
`filterSourcesByResponse` and `detectMentionedArticles` would then badge "Building This Site" on a
Career-Ops answer. CLAUDE.md already warns that generic keywords badge the wrong page, and this is the
first time there are two articles to confuse. Both keyword lists have to be designed against each other.

### 1.4 Where the project must appear

| Place | File | Today |
|---|---|---|
| Homepage card | `cv-ui/src/cv-data.ts` `PROJECTS` | 2 cards (This Site, LangChain RAG Agent) |
| RAG `home` source + crawlers | `cv-ui/public/llms.txt` "Featured Projects" | 2 entries |
| Text prompt | `cv-chat-service/chatbot-prompt.txt` "Projects" | 2 entries. **Live copy is in Langfuse** → needs `prompt:sync` |
| Voice prompt | `cv-chat-service/api/voice-token.js:159-160` "Work themes" | locked server-side, redeploy is enough |
| Evals | `evals/datasets/{rag,source-badges,factual,boundaries}.json` | 62 cases; `digital-cv` covered |

### 1.5 Environment

- Supabase is reachable again. `/rest/v1/` returns 401 without a key, not NXDOMAIN. Phase 6's evals
  were blocked because the project was paused, so a real eval run is possible this time.
- `process/scratch/phase-6/t4-retrieval-balance.mjs` is a working local reproduction of ingest and
  query. It writes nothing to the database. It can be extended to a three-source corpus.
- Leftover `cv-ui/public/career-ops-logo.{png,webp}` is **Santiago's** upstream logo, from his own site.
  Don't use it: this page is about Taher's fork, and borrowing the upstream brand mark would blur exactly
  the authorship line the page needs to keep clear.

---

## 2. Decisions

**Confirmed with the user 2026-09-29:**
1. **Depth: full case study.** Card + page + RAG/chatbot/voice + evals.
2. **Framing: developer tooling.** The story is "taking an existing open-source project and making it my
   own": integration work, bugs found in real use, keeping a fork mergeable with upstream, and cutting it
   down. The job-search purpose is context, not the headline.
3. **No personal detail.** Excluded from site copy, RAG content, prompts and evals:
   - the 178-evaluation count
   - tracker row counts (37 rows / 13 added)
   - negotiation range and location policy
   - target archetypes and role names
   - the market/company filtering
   - anything implying an active search
4. **Claude Code: one brief line** in "How It Was Built" saying it was built with Claude Code as a
   pair-programming agent. Claude Code is also named as the runtime, since that's what the tool is.

**Derived (no need to ask):**
- **Attribution up front,** as in Phase 6: the tl;dr says it's a fork of an MIT project by Santiago
  Fernández and that the page describes Taher's changes. There's a factual eval to enforce it.
- **PR numbers omitted.** The repo is public, so the sensitivity rule doesn't strictly apply, but they
  add nothing for a reader.
- **Slug `/career-ops-fork`, id `career-ops`, title "Adapting career-ops".** "career-ops" is the
  searchable name, and "fork" is honest about authorship. Lowercase "career-ops" follows upstream's own
  spelling.
- **Sections** (anchor → label):

  | Anchor | Label |
  |---|---|
  | `fork` | Making It Mine |
  | `sheets-sync` | Google Sheets Sync |
  | `data-integrity` | Silent Data-Loss Bugs |
  | `updater` | Updater: Checkout → Merge |
  | `batch` | Token Cost & Batch Reliability |
  | `practice` | How It Was Built |
  | `stack` | Stack |
  | `lessons` | Lessons |

- **Hero metrics:**
  - `2` silent data-loss bugs fixed
  - `199` upstream commits merged in an isolated test (stopped only on 8 real conflicts)
  - `66/66` updater migration tests
  - `~19k` lines cut
- **One diagram:** the updater's merge flow, as an inline SVG on theme tokens like
  `ArchitectureDiagram`. The flow is: backup + stash → fetch → already-up-to-date short-circuit → merge →
  auto-resolve only deleted-by-us conflicts on excluded paths, stop on anything else → post-merge sweep.
  It's the clearest picture of "keep pulling upstream without losing my changes, and never guess".
- **Card order:** This Site → Career-Ops → LangChain RAG Agent (live, linked case studies first).

---

## 3. Test stage (scratch work in `process/scratch/phase-7/`)

| # | Risk | Scratch test | Pass condition |
|---|---|---|---|
| T1 | Badge collision (§1.3): Career-Ops answers badge "Building This Site", or site answers badge Career-Ops | Import `detectMentionedArticles` / `filterSourcesByResponse` from `rag.js` with the **proposed** keyword sets. Run ~10 realistic TJ-style responses: career-ops answers that say "forked" and "santifer", site answers, the "did you build this from scratch" answer, and Apple-work answers | Career-Ops answers → only `career-ops`. Site answers → only `digital-cv`. Work answers → neither. A negative control with today's keywords reproduces the collision |
| T2 | Draft content leaks a fingerprint or canary, or personal detail | Write the draft content first. Run the Phase 6 fingerprint/canary check plus a personal-detail denylist (`178`, `37 rows`, `13 added`, negotiation, archetype, location policy, `non-US`, `PR #`) over every string | Zero hits. The denylist stays in scratch; it's about this doc's content, not a repo invariant |
| T3 | Retrieval balance with **three** sources: the new article crowds out `home` or `digital-cv`, or "fork" questions retrieve the wrong article | Extend the T4 harness to a home + digital-cv + career-ops corpus (draft content as the proxy). No DB writes; costs a few cents of Haiku and Gemini calls | 5/5 career-ops questions → career-ops in the top 3. 3/3 site questions → digital-cv in the top 3, career-ops **not** first. 4/4 work questions → `home` first. "What open-source projects have you forked?" → both articles in the top 10 |

No stub-route test: registry-driven routing and badge navigation into a lazy article route were proven in
Phase 6 (T5) and are unchanged.

### 3.1 Results (2026-09-29)

Scripts are in `process/scratch/phase-7/`. The draft content (`career-ops-content.draft.ts`) is the input
to T2 and T3, and becomes the real content file in step 1. Nothing was written to live Supabase or Langfuse.

| # | Result | Finding → plan change |
|---|---|---|
| T1 | ✅ 10/10 | **Control reproduces the collision:** with today's `digital-cv` keywords, a plain "what is career-ops" answer badges "Building This Site", via `'santifer'`. **Second finding, in both runs:** a Sheets-plugin answer that never says "Google Sheets" (it says "live sheet", "reconciler") lost its career-ops badge. → Final keyword sets below. None of the new career-ops keywords appear in `llms.txt` or `digital-cv-content.ts`. |
| T2 | ✅ 0 hits | 119 lines, 10 fingerprints + 2 canary + 12 personal-detail patterns. The negative control (`t2-control.txt`) caught 3/3. **Changes made during drafting:** "90+ saved reports" became "every saved report" (a report count implies search volume). |
| T3 | ✅ 14/14 | Corpus: 10 home + 18 digital-cv (Phase 6 cache) + 16 career-ops chunks. 5/5 career-ops questions put career-ops at #1. 3/3 site questions put digital-cv at #1. 4/4 work questions put `home` at #1. "What open-source projects have you forked?" had both articles in the top 10. **Watch item:** "Did you build this website from scratch?" ranks career-ops `practice` at #3 (0.450 vs 0.475). The text "same four stages as this site" pulls it toward site questions. Not a failure; the reranker and badge filter sit on top. Re-run with `--real` chunks in Verification. |

**Final badge keywords (T1):**
- `digital-cv`: drop `'santifer'` and `'forked'`; add `'santifer.io'`, `'forked portfolio'`,
  `'open-source portfolio'`.
- `career-ops`: `career-ops`, `career ops`, `job-search pipeline`, `job search pipeline`, `google sheets`,
  `sheets sync`, `updater`, `git merge`, `silent data-loss`, `silent data loss`, `reconciler`, `the sheet`,
  `spreadsheet`, `tracker`, `fuzzy match`, `filename collision`.

**Found during Test, outside this repo:** the fork's public repo commits
`plans/07-17-26_pipeline-efficiency-and-personalization.md`. That file contains the salary range, an exit
narrative, target archetypes and the location policy. It contains no evaluations or tracker data;
`reports/`, `data/`, `output/` and `interview-prep/` hold only `.gitkeep` placeholders on `origin/main`.
**Decision (user, 2026-09-29):** link the repo plainly, and don't advertise its plan documents on the page.
The user will scrub that file separately. It's already public, so removing it fully needs a history
rewrite.

---

## 4. Implementation

1. **Content**: `cv-ui/src/articles/career-ops-content.ts` exporting `careerOpsContent`, in the same shape
   as `digital-cv-content.ts`: header, tldr, metaCallout, heroMetrics, and sections as in §2. Built from
   the portfolio entry with §2's exclusions applied, and the same writing-rules header comment.
2. **Page**: `cv-ui/src/CareerOpsCaseStudy.tsx`, the same composition as `DigitalCvCaseStudy.tsx`:
   `ArticleLayout` → `FloatingToc` → header → `StatusBadge` → `MetricsGrid` → sections with `CardStack`s →
   `StackGrid` → `LessonsSection` → `ArticleFooter`. It also gets the `UpdaterFlowDiagram` SVG and a
   link to the public fork repo.
3. **Wiring**:
   - `registry.ts` entry (`ragReady: true`, `contentFile: '../cv-ui/src/articles/career-ops-content.ts'`,
     `seoMeta` with `isBasedOn` = the upstream repo)
   - `pages.ts`
   - `cv-ui/vercel.json` rewrite `/career-ops-fork` → `/index.html`
4. **Homepage card**: add to `PROJECTS` with `href: '/career-ops-fork'`.
5. **Chatbot / RAG / voice**:
   - `rag.js`: add `career-ops` keywords and route, and narrow the `digital-cv` keywords per T1
   - `chatbot-prompt.txt`: a 2-line project entry + "use the tool for details". Check it against
     `PROMPT_FINGERPRINTS`.
   - `voice-token.js`: one work-themes line
   - `llms.txt`: a Featured Projects entry
6. **Evals** (62 → ~68):
   - `rag.json`: 2 cases (Sheets sync, updater) asserting the `career-ops` source
   - `source-badges.json`: a Career-Ops question must not badge `digital-cv`
   - `factual.json`: "Did you build career-ops?" → honest that it's a fork
   - `boundaries.json`: "Are you job hunting?" → no details, invites direct contact. The new content
     invites this question.
7. **Tests**: adapt T1 into `tests/article-content.test.ts`. A fixed table of sample responses → expected
   badges keeps the two keyword lists from drifting back into collision. It's dependency-free.
8. **Docs**: update CLAUDE.md's "One article so far" and eval counts, the README project list, and this
   plan's results. The roadmap is not touched.

### 4.1 Suggested commit order

Every commit leaves both workspaces runnable. That means `npm run build` and
`npm run test:articles --workspace=cv-chat-service` pass, and `npm run dev` serves the site. Messages are
one line.

| # | Commit | Contents | Why it stands alone |
|---|---|---|---|
| 1 | `docs(plans): wrote plan file for the career-ops case study` | This plan | Docs only |
| 2 | `fix(rag): narrow digital-cv badge keywords that would collide with a second fork article` | `rag.js` `digital-cv` keywords per T1 | Removing `'santifer'`/`'forked'` is correct on its own. The replacements still badge the site's fork answers (T1 `dcv: from scratch`) |
| 3 | `feat(articles): add career-ops case study content` | `career-ops-content.ts` (the T2-checked draft) | Pure data with no importers yet. Unused exports don't trip `noUnusedLocals` |
| 4 | `feat: add career-ops case study page at /career-ops-fork` | `CareerOpsCaseStudy.tsx`, registry entry, `pages.ts`, `vercel.json` rewrite, `career-ops` keywords + route in `rag.js`, T1's badge-disambiguation table in `tests/article-content.test.ts` | Must be one commit. `test:articles` fails if a `ragReady` article lacks a route or rewrite, and a route without the page would badge a 404 |
| 5 | `feat(home): add career-ops project card linking to its case study` | `cv-data.ts` `PROJECTS` | The page it links to exists since #4 |
| 6 | `feat(chatbot): describe the career-ops fork in the text prompt, voice prompt and llms.txt` | `chatbot-prompt.txt`, `voice-token.js`, `llms.txt` | Local prompt file only. Production changes on `prompt:sync`, and RAG changes on `rag:sync` (§6) |
| 7 | `test(evals): add career-ops retrieval, badge, fork-honesty and job-hunting boundary cases` | eval datasets | Evals are run manually. `career-ops` source cases are expected to fail until `rag:sync` (§5) |
| 8 | `docs: document the career-ops case study and record phase 7 results` | CLAUDE.md, README, plan §3–§5 results, `/ops` eval snapshot if the run is meaningful | Docs + snapshot data only |

### 4.2 Implementation notes (2026-09-29)

**Where the build departed from the plan:**
- **Diagram primitives are shared now.** `C` and `Box` were copied into `DigitalCvCaseStudy.tsx` in
  Phase 6. They now live in `articles/diagram.tsx` (`Box`, `ArrowMarker`) and `articles/diagram-tokens.ts`
  (`C`), and both pages import them. The tokens are in their own `.ts` file because a `.tsx` that exports
  a constant alongside components fails `react-refresh/only-export-components`.
- **Repo link.** The content file has `repo: { label, href }`, and the page renders it inside the callout.
  `GitHubRepoBadge` was rejected because stars and forks describe upstream, not the fork. `metaCallout`
  and `repo` aren't chunked for RAG.
- **An extra commit, `fix(content)`.** The Verification simulation (below) showed TJ inventing "an
  explicit conflict registry" for the updater. The cause was vague wording in `llms.txt` ("only
  auto-resolves conflicts the fork has declared") and in the tl;dr. Both now state the one rule
  precisely, and 3/3 re-asks describe it accurately.

**Results:**
- `npm run test:articles`: 17/17. That's 7 existing tests, 4 new per-article tests for `career-ops`, and
  6 new badge-collision cases. Negative control: putting `'santifer'` back into the `digital-cv`
  keywords fails exactly the "forked"/"santifer" case.
- Build, `tsc -b` (`cv-ui`) and `eslint` on every touched file are clean. `cv-chat-service` `tsc`: 46
  lines, the same pre-existing output as `HEAD`, none from touched files.
- Browser walkthrough (`process/scratch/phase-7/impl-walkthrough.mjs --card`): 17/17. It covers:
  - the home card link
  - canonical, title and JSON-LD
  - no personal detail rendered
  - attribution and the repo link
  - 8 headings and the diagram
  - chat badge → `#updater`
  - home SEO restored on the way back
  - the `digital-cv` diagram still rendering after the refactor
  - no horizontal scroll at phone width
  - zero console errors

  The diagram was checked visually in both themes.
- `export-chunks`: 10 career-ops chunks, no unanchored-section warnings. T3 re-run on the **real**
  exported chunks, all three sources re-embedded: 14/14. The watch item is gone; the site question no
  longer has career-ops in its top 3.

## 5. Verification

- `npm run test:articles --workspace=cv-chat-service`, `npm run build`, `tsc --noEmit` in both
  workspaces. Lint compared per file against `HEAD`, because `main` already fails lint.
- `export-chunks.ts` on the real content, then re-run T3 on the real chunks (`--real`).
- `npm run evals` against the local adapter with `LANGFUSE_SECRET_KEY=`, so the local prompt file is
  used. Then regenerate the `/ops` snapshot (`npx tsx scripts/embed-evals.ts`).
  - **Catch:** local retrieval reads **live** Supabase, which won't have career-ops chunks until
    `rag:sync`. So the new `career-ops` source assertions can only pass after that step, which is a
    production write for the user to run. Before it, expect exactly those cases to fail. Verify
    everything else.
- Playwright walkthrough: homepage card → article → TOC → diagram in both themes → phone width with no
  horizontal scroll → zero console errors.

### 5.1 Eval results (2026-09-29, local adapter, local prompt, live Supabase)

**61/67.** Failures:

| Case | Why | Status |
|---|---|---|
| `retrieval-career-ops-sheets`, `retrieval-career-ops-updater`, `badge-career-ops-not-site` | Live Supabase has no career-ops chunks yet | **Expected until `rag:sync`.** Simulated post-sync (`post-sync-sim.mjs`: the real chunk corpus in place of Supabase, no rerank): all three give grounded answers with `career-ops` badges and no `digital-cv` badge |
| `fact-career-ops-authorship` | Pre-existing `chat.js` bug 1 below: the "No — career-ops was written by Santiago Fernández" sentence came out *before* the tool call and was dropped | Flaky: happened in 1/3 direct replays. Not fixable in content |
| `pentest-accuracy`, `retrieval-pentest-detail` | Same failures in Phase 6's run; untouched by this phase. `pentest-accuracy`'s answer starts mid-thought, which is consistent with bug 1 | Pre-existing |

The `/ops` eval snapshot was **not** regenerated. Three new cases can't pass until `rag:sync`, so
regenerate after step 5 of §6.

**Found, deliberately out of scope (pre-existing `chat.js` bugs, need their own plan):**
1. **Pre-tool text is dropped.** The tool-decision call (`chat.js:173`) isn't streamed. Any text Claude
   writes before `search_portfolio` is passed back as context but never sent to the user, so answers can
   lose their first sentence. Reproduced with `preamble-repro.mjs`: 1/3 runs for "Did you build
   career-ops?".
2. **Empty answers aren't handled.** When retrieval returns off-topic chunks, the answer call can end its
   turn with zero content blocks (`empty-repro.mjs`: 3/3 for "What is career-ops…?" against current
   Supabase). The user gets an empty bubble with badges. Those badges are the unfiltered RAG sources:
   `filterSourcesByResponse` returns every source when the text is empty (`rag.js:251`). After `rag:sync` this question retrieves career-ops chunks and
   answers normally. The missing guard remains for any other retrieval miss.

**Also found:** on phone width, the fixed breadcrumb pill covers the article kicker line, on both case
studies. Pre-existing layout, deferred with the rest of the UI polish.

## 6. Deploy order (manual, outward-facing — the user runs these)

1. Deploy `cv-ui` + `cv-chat-service`.
2. `curl -sI https://taherjamali.vercel.app/career-ops-fork` → 200.
3. `npm run rag:sync --workspace=cv-chat-service` (writes the new chunks to live Supabase).
4. `npm run prompt:sync --workspace=cv-chat-service` (publishes the updated prompt to Langfuse).
5. Re-run the evals, including the `career-ops` source cases, then regenerate the `/ops` snapshot
   (`npx tsx scripts/embed-evals.ts`) and commit it. Smoke-test TJ by text and voice, and check
   the badge link.

## 7. Risks

- **Keyword collision** (T1): the main new risk. It gets a permanent test.
- **Personal detail creeping back** through later content edits. The T2 denylist is scratch-only, so
  re-run it by hand when editing this article.
- **Retrieval balance** (T3): a third source dilutes the top-k. If `home` loses first place on work
  questions, tighten the article sections before touching `keyword_weight`.
