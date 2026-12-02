# Phase 8 — Redesign: the Assessment Report

**Status:** ❌ Rejected (2026-12-02). Built in full, then rejected on Taher's manual test. The whole
implementation is parked on the branch `phase-8-assessment-report-rejected` (15 commits, never pushed).
`ui-overhaul` was rewound to before the redesign (`4c4d53a`). This file stays as the record. A new attempt
gets its own plan.

**Why it was rejected (Taher, 2026-12-02):** "it looks really bad… very rigid and blocky. It looks like a
basic template that I just copied a bunch of text to." He felt the previous look might be a little better.
The report metaphor was applied literally to every element (every section a ruled table, every box a
bordered cell, condensed caps labels everywhere), and the result read as a template, not as design. Every
automated check passed (contrast, detector, the finish review's "ship after fixes"), and none of them caught
this.

**What he liked, to carry into the next attempt:** making the AI assessor (TJ) far more visible, and saying
outright that visitors can talk to it by **text and voice**.

**Carried over to `ui-overhaul`:**
- `ab16ce7`: the page-to-chat handoff (`open-chat.ts`, T4). A question handed to the chat is sent exactly
  once, and if TJ is still answering it waits instead of being dropped. Four tests cover it in
  `homepage-ui.test.mjs`.
- `1def58a`: the colour tokens are registered with Tailwind (`@theme inline`), so hover, focus and opacity
  classes work (§7.2). On `/ops` the login field's own focus border now applies; nothing else visibly
  changes.

**Still valid for the next attempt:**
- T4 and its design (§5.1)
- the `/ops` pixel-diff harness in `process/scratch/phase-8/t3-ops-shots.mjs`
- the finding that `/ops` reads `--primary` and `--accent` from JS
- the print-PDF and capture scripts in `process/scratch/phase-8/`

**Process lesson:** show Taher a rendered first screen (and one inner section) and get his reaction
*before* building site-wide. A direction chosen on a decision page is not the same as a look he has seen
on his own content.

<details><summary>Original status line</summary>

Implemented (2026-12-02): steps 1–5 built and committed, finish review done and its fixes in (§7.5),
`cv-ui/DESIGN.md` written.
</details>

**Goal:** replace the look inherited from the santifer.io fork with a world built for this product: **the CV as
a signed assessment of one engineer**. The scope is the scope, findings backed by evidence, and an assessor
(TJ) you can question. It covers the homepage and both case studies. `/ops` keeps its own look.

**Where this comes from:**
- step 5 of `docs/plans/UI-overhaul.md`
- product truth in `cv-ui/PRODUCT.md`
- the direction contract in `cv-ui/.impeccable/surfaces/src-app-tsx.md`

---

## 1. Decisions already made with the user (2026-12-01)

- **Redesign:** a full redesign around the thesis, not a tidy-up of the current look.
- **Readers:** recruiters and technical readers matter equally. The lean is AI / agent engineering.
- **First screen:** it must prove *TJ is real, right now*.
- **Must not feel like:**
  - a generic AI-startup landing
  - a hacker or terminal costume
  - a template-minimal résumé
- **Reach:** the homepage and the case studies. `/ops` stays as it is.
- **Binding:** the tagline and the name TJ. Everything else is open.
- **Visual world:** the **Assessment Report**, chosen on the decision page over the rolled Departures Board,
  six declined catalog challengers and the category standard. Build path: code-led (no image generation
  here).

---

## 2. What Investigate found

### 2.1 The look is mostly tokens, with hard-coded exceptions

- **Theme tokens:** `src/index.css` defines HSL tokens (`--background`, `--primary`, `--card`, …) in
  `:root`, a `prefers-color-scheme: dark` block and `.dark`. Most components use those tokens through
  Tailwind classes:
  - `bg-card`: 9 uses in `App.tsx`, 8 in `components.tsx`, 19 in `content-types.tsx`
  - `text-primary`: 13 / 20 / 21
- **Gradients:** the cyan→purple gradient is wired through `--gradient-from` / `--gradient-to` and the
  `bg-gradient-theme*` utilities. Uses: `App.tsx` 3, `FloatingChat.tsx` 8, `components.tsx` 1,
  `content-types.tsx` 1.
- **Old theme scaffolding:** `index.css` still carries the fork's colour-profile scaffolding
  (`theme-cyber`, `theme-warm`, `theme-blueprint`, about 150 lines). Nothing activates it. Remove it.
- **Fonts:** self-hosted in `public/fonts/` (Space Grotesk for display, DM Sans for body) and mapped in
  `@theme` (`--font-display`, `--font-sans`). Both faces are on Impeccable's overused list. The detector
  already flags Space Grotesk.
- **Theme before first paint:** `index.html:85` reads `localStorage.theme`, falls back to the system
  preference, and sets `dark` or `light` on `<html>`. `<html>` ships as `class="dark"` with
  `meta color-scheme=dark`.

### 2.2 `/ops` is mostly insulated

- **Colours:** `OpsDashboard.tsx:45-51` and `OpsAuth.tsx:27-29` override the colour tokens with
  `!important` in their own `<style>` blocks, so the token swap won't reach them.
- **Fonts:** both use `font-display` / `font-sans`, so they **would** inherit new faces. Pin `/ops` to its
  current fonts. Keep the two existing woff2 families in `public/fonts/` for `/ops` only.

### 2.3 Case-study components

- `articles/components.tsx` (575 lines) and `articles/content-types.tsx` (1475 lines) hold about 40
  content blocks: H2/H3, Prose, Callout, DataTable, Timeline, CodeBlock, FloatingToc, ArchitectureDiagram,
  and so on.
- They're shared by both case studies. The page files (`DigitalCvCaseStudy.tsx`, `CareerOpsCaseStudy.tsx`)
  are thin, about 150 lines each.
- **Approach:** restyle the blocks, not the pages, and carry over the content untouched.
- `content-types.tsx:753` and `ops/KpiCard.tsx:29` carry the "coloured bar down one side of a rounded box"
  pattern the detector flags. The first is in scope; KpiCard isn't (it's `/ops`).

### 2.4 Pieces that already fit the world

- **Navigation:**
  - The section pill (`HomeToc`) becomes the report's **running header**: report title, current section,
    and the section index in a dropdown.
  - Its behaviour stays as it is: keyboard support, Escape, focus return, and the `test:ui` coverage.
- **Asking TJ:** the `tj:open-chat` event (step 2) already lets a page CTA open the chat. Extending it with
  `detail.query`, so the chat opens *and sends* the question, is a few lines.
- **Print:** `[data-print-hide]` and the print stylesheet (step 1c) make "print the report" a real
  feature.

### 2.5 Content mapping (no new claims)

| Report part | Source | Notes |
|---|---|---|
| Cover: subject block | `PROFILE` (name, title, location, availability) + `EXPERIENCE[0].company` | facts already approved |
| Cover: executive summary | `PROFILE.tagline` (h1) + `PROFILE.summary` | |
| Cover: questions for the assessor | the existing chat prompts in `FloatingChat` (`CHAT_STRINGS.prompts`) | reuse the existing questions |
| Experience | `EXPERIENCE` | each bullet becomes a numbered finding (F-01…), quantified the same way |
| Projects | `PROJECTS` | each project gets an **evidence** column, built only from real links: "Case study (Appendix A)", "Public repo", "Live: ask TJ" |
| Skills | `SKILLS` | an appendix table by category instead of a 26-tag wall |
| Education | `EDUCATION` | credentials line |
| Contact | `PROFILE` | the sign-off / signature block |
| Case studies | unchanged content | presented as Appendix A and Appendix B |

**Severity ratings are not used.** Rating Taher's own projects by severity would be an invented scale. The
report world comes from the form (register, IDs, evidence references, sign-off), never from fake
assessments. Section names stay the conventional ones (Experience, Projects, Skills, Education, Contact),
because recruiters scan for them.

---

## 3. Decisions for this review

| # | Decision | Recommendation |
|---|---|---|
| D1 | Asking from the cover: **(a)** the question box hands off to the chat panel (it opens and sends) or **(b)** TJ answers inline on the cover | **(a).** It reuses the whole chat stack (streaming, RAG badges, retry, voice) and keeps one conversation. (b) means a second streaming client to maintain. |
| D2 | Typefaces | **Archivo** (variable weight *and* width) for everything: expanded black for the cover title, condensed for running heads and table headers, regular for body. Plus **JetBrains Mono** only for finding IDs, evidence references and code. Neither is on the overused list. Validated in the Test stage (T1). |
| D3 | Theme default | **Follow the system preference.** A paper report reads light by default; the dark "PDF viewer" variant is fully supported. Today `<html>` hard-defaults to dark. |
| D4 | Headshot (**superseded, §3.1**) | Keep it in the cover's subject block as a small rectangular ID-style photo: no glow ring, no fake verified badge. |
| D5 | Gradient and decor removal | Remove the dot grid, GridSnakes, orbs, the glow ring and the verified badge, plus the unused colour-profile CSS. Report furniture (rules, running header, register) replaces them. |

**Outcome of the review (2026-12-01):** Taher accepted D1 (a), D2, D3 and D5 as recommended. D4 is replaced:
he doesn't want the headshot used anywhere, so it goes (§3.1).

### 3.1 D4 revised: no photo; a document-control block takes its place

- **What goes:**
  - the hero headshot (`App.tsx:455`)
  - the article byline avatar and the footer avatar (`articles/components.tsx:102`, `:166`)
  - the image files themselves (`public/headshot.{png,webp}`, `public/headshot-sm.{png,webp}`). They are
    publicly served even when nothing links to them.
  - Nothing else references them: no `og:image`, JSON-LD or `llms.txt` use. `FloatingChat`'s avatar is
    already a monogram.
- **What replaces it on the cover:** the **document-control block** every real assessment report carries
  on its cover. It is a small ruled table beside the subject block:

  | Field | Value | Source |
  |---|---|---|
  | Prepared by | Taher Jamali | `PROFILE.name` |
  | Assessor | TJ, the AI on this record (ask below) | existing persona |
  | Revision | short commit hash of the deployed build | build time (see below) |
  | Issued | build date | build time |

- **Subject row dropped (T1):** the sketch showed a "Subject" row repeating the name beside it, so it was cut.
- **Why this:** it is native report furniture, not a stand-in picture. The revision and date are real and
  change on every deploy, so the cover says "this record is current" with a checkable fact. That is what the
  first screen has to prove. It invents nothing.
- **Build-time values:** `vite.config.ts` `define`s `__REVISION__` from `VERCEL_GIT_COMMIT_SHA` (set on
  Vercel builds), falling back to `git rev-parse --short HEAD` locally, then `dev`. `__ISSUED__` is the
  build date. The same pair feeds the running footer.
- **Case-study byline:** "Prepared by Taher Jamali" plus the date line, with no avatar. The footer keeps
  name and title.
- A real photo can come back later as a field of this block if Taher ever wants one.

---

## 4. Plan

### Step 1 — World foundation (tokens, type, theme)
- **New colour tokens (light and dark),** with the values validated in T2 (§5.1):
  - paper, ink, muted ink, rule
  - finding-red: used only for the active state and the "you are here" mark
  - reference-blue: links
- **Gradient tokens:** retire `--gradient-from` / `--gradient-to` and the `bg-gradient-theme*` utilities.
  Map each use to a solid token.
- **Fonts:** self-host Archivo and JetBrains Mono (latin + latin-ext woff2, from `process/scratch/phase-8/fonts/`)
  and update `@theme`. Preload Archivo latin. Pin `/ops`
  to Space Grotesk / DM Sans in its style block.
- **Theme:** apply D3 in `index.html`'s pre-paint script and remove the default `class="dark"`.
- **Theme the browser's own surfaces:** text selection, focus rings, scrollbars, link underline offset, and
  tabular numerals in tables.
- **Remove:** the `theme-*` scaffolding and the unused keyframes it carries.

### Step 2 — Homepage as a report
- **Cover (first viewport):**
  - running header
  - subject block with the document-control block beside it (§3.1). No photo.
  - the tagline at display scale
  - the summary
  - the "Questions for the assessor" box: a field plus 3 suggested questions, sending through
    `tj:open-chat` with `detail.query`
  - the sign-off line: email, copy email, GitHub, LinkedIn, and the résumé when it exists
- **Experience:** engagement blocks with the findings register (F-01… per bullet).
- **Projects:** a register with an evidence column. The case-study links read "Appendix A / B".
- **Skills:** an appendix table by category.
- **Education:** a credentials line.
- **Contact:** the signature-block close.
- **Running header:** `HomeToc` restyled as the running header. On wide screens the sidebar index becomes
  the report's margin index.
- **Retire:** `GridSnakes`, the orbs, `SectionHeading`'s icon tiles, the badge, the dot grid, and the
  headshot with its files (§3.1).

### Step 3 — Chat in the world
- `FloatingChat` reskinned as "the assessor":
  - a paper panel with a ruled header
  - visitor messages as quoted questions (solid fill, AA contrast; this fixes the low-contrast cyan bubble
    from the critique)
  - TJ's answers as set text
  - RAG source badges as evidence references
- The launcher keeps its label and the phone-hero rule. Its face drops the gradient monogram.
- The chat opens and sends a `detail.query` from the cover.

### Step 4 — Case studies as appendices
- Restyle the article blocks in `components.tsx` and `content-types.tsx`: headings with appendix
  numbering, Callout, DataTable, Timeline, CodeBlock, metrics, the FAQ block, FloatingToc as the margin
  index, and `ArticleHeader` / `ArticleFooter` (both lose the avatar, §3.1).
- Replace the side-stripe at `content-types.tsx:753` with a full rule or a tint.
- `GlobalNav`'s breadcrumb pill becomes the running header for "Appendix A — …".

### Step 5 — Print, motion, finish
- **Print:** the print stylesheet turns the page into a real printed report: running header and footer,
  page breaks at sections, link URLs printed after external links.
- **Motion:** one authored moment. The cover's register rows settle in once on load. Everything else stays
  still. Reduced motion snaps it.
- **Finish (per the direction contract's FINISH line):**
  - `impeccable detect`
  - first-viewport captures at desktop and phone
  - the shipped finish reviewer
  - the documenter writes `cv-ui/DESIGN.md` + `.impeccable/design.json`
  - re-run `/impeccable critique` against the 18/32 baseline

---

## 5. Test (before implementing)

Scratch work goes in `process/scratch/phase-8/`.

| # | Risk | Check |
|---|---|---|
| T1 | Archivo's width axis and JetBrains Mono load from self-hosted woff2 and render the cover title, condensed heads and IDs as intended; payload size | `impeccable font-fetch`, a static HTML sketch of the cover at 1440 and 390, file sizes |
| T2 | The palette meets AA in both themes (body ≥ 4.5:1, finding-red and reference-blue on paper and on dark) | a computed contrast table |
| T3 | Re-tokenising leaves `/ops` visually unchanged | before/after screenshots of `/ops` login and dashboard |
| T4 | `tj:open-chat` with `detail.query` opens the panel and sends exactly once, also when the chat is already open or a reply is streaming | a Playwright check against the mocked `/api/chat` (same harness style as `homepage-ui.test.mjs`) |
| T5 | The findings register reads well at 390px (IDs, quantities, wrapping) with the real `EXPERIENCE` bullets | a static sketch with the real text |
| T6 | The existing `test:ui` suite keeps passing through the restructure (pill → running header, CTA moves) | run it after each step; update selectors only where the element's purpose is unchanged |

**After implementation:**
- **New tests:** the T4 checks (`t4-handoff.test.mjs`) and a T5 layout check join
  `cv-ui/tests/homepage-ui.test.mjs`. T3's `compare` runs after commits 2 and 3 and must report 0 px.
- **Article tests:** `npm run test:articles` (content invariants) must stay green, because the article
  content isn't touched.

---

### 5.1 Test results (2026-12-01)

Scratch work is in `process/scratch/phase-8/`: `cover.html` / `cover-dark.html` with `shots*/`, `fonts/`,
`contrast.py`, `t4-handoff.test.mjs`, `t4-spike.patch`, `t3-ops-shots.mjs`, `ops-baseline/`.

**T1, fonts and cover: pass.**
- **How the fonts were fetched:** `impeccable font-fetch` only takes weights, not the width axis. So both
  families came straight from the Google Fonts CSS2 API (`Archivo:wdth,wght@62..125,100..900`,
  `JetBrains Mono:wght@400..700`). One variable file per subset covers every weight and width.
- **Payload:** latin (the subset this site loads) is Archivo 90 KB + JetBrains Mono 31 KB = 121 KB. Today it
  is 85 KB (Space Grotesk 22 + DM Sans 63). Preload Archivo latin.
- **Rendering:** the expanded black title (`font-stretch: 118%`, weight 860), the condensed caps (75%) and
  the mono IDs all render from the self-hosted files at 1440 and 390, in light and dark.
- **The sketch changed the plan in four places:**
  - **Title scale:** at `5.4rem` the title pushed the questions box below the fold at 1440×900. Use
    `clamp(2.25rem, 4.6vw, 4.35rem)` with `max-width: 19ch` (three lines). Then all four cover parts and the
    sign-off fit in 900px.
  - **Side heads on phone:** at desktop, the cover's part labels (Subject, Executive summary) sit in a
    148px margin column as report side heads. On phone they would become eyebrows above the headings, which
    the craft floor bans, so below 720px they're hidden. "Questions for the assessor" stays as the field's
    real `<label>`.
  - **Document control on phone:** the table collapses to one mono line under the subject block
    (`Rev 1dec8c0 · issued 2026-12-01`). On a 390×844 phone, the question field is visible at the fold and
    the three suggestions sit just below it.
  - **No duplicate section names:** on desktop the margin label duplicated the section h2 ("Experience"
    twice). In the build, a section's h2 *is* its margin side head; the body column doesn't repeat it.
  - **Phone footer:** the running footer wraps badly at 390. Stack its two halves.

**T2, palette contrast: pass, no failures.** These are the values to ship in Step 1:

| Token | Light | Dark | Worst text pair |
|---|---|---|---|
| paper | `#f4f6f8` | `#16191d` | |
| paper-2 (field tint) | `#e9edf1` | `#1f2328` | |
| ink | `#12161a` | `#e4e8ec` | 14.32:1 (dark) |
| ink-muted | `#4a5560` | `#9aa5b0` | 6.31:1 on paper-2 (dark) |
| rule (hairline, non-text) | `#c3cbd3` | `#353c44` | n/a |
| rule-strong (input border) | `#6f7b87` | `#7b8692` | 3.67:1 UI (light) |
| finding-red | `#b3242b` | `#f2726b` | 6.05:1 (light) |
| reference-blue | `#1d4cb3` | `#8fb3ff` | 6.52:1 on paper-2 (light) |
| selection | `#c9d8f5` | `#2c4170` | ink on it 8.13:1 |

The button's hover state (paper text on a reference-blue fill) is 7.08:1 light and 8.45:1 dark.

**T3, `/ops` unchanged: harness ready, baselines captured.**
- `t3-ops-shots.mjs baseline` captures `/ops` login and overview in both colour schemes, with
  `/api/ops/*` mocked from fixtures (eval data from the committed `_eval-results.json`) and the clock frozen.
- `compare` re-captures and pixel-diffs. A re-run on the unchanged tree differs by **0 px** on all four, so
  any diff after Step 1 is real.
- **Watch in Step 1:** the `/ops` charts take series colours from `hsl(var(--primary))` and
  `hsl(var(--accent))` in JS (`OpsDashboard.tsx:227-281`). Its `!important` override block must keep
  covering both tokens.

**T4, `detail.query` handoff: pass with a different design than "a few lines in the listener".** Reading
the code found two defects in the obvious version:
- **Stale listener:** the `tj:open-chat` listener is registered once (`useEffect(…, [])`), so it can't call
  the current `sendMessage`.
- **Lost question:** `sendMessage` returns silently while `isLoading`, so a question asked mid-reply would
  be dropped.

**The fix:**
- The listener stores the query in a one-slot `pendingQuery` state.
- An effect on `[pendingQuery, isLoading]` sends it once the chat is idle, and clears the slot first.
- Repeated dispatches of the same question collapse into the one slot. A new question replaces a pending
  one.

**Verification:**
- The spike (`t4-spike.patch`, +14 / −1 lines in `FloatingChat.tsx`) passed tsc and ESLint and **5/5** checks under StrictMode in dev:
  - from closed
  - already open
  - mid-reply (the second question waits, then sends exactly once)
  - double dispatch
  - no query (today's CTA, opens without sending)
- With the spike reverted, the first four checks fail, so the check can tell the two apart. The spike was
  reverted; Step 3 / commit 7 applies it for real.

**T5, register at 390: pass** with the real `EXPERIENCE` text.
- IDs (F-01…F-08) sit in a 48px mono gutter, and the findings wrap cleanly at about 32 characters.
- The quantities already in each bullet are set in semibold tabular figures. A separate "measure" column was
  not used, because it would mean writing new derived copy for each bullet.
- IDs run across engagements (F-06…F-08 for Chirality), so a finding ID is unique on the page.

**T6, existing suite: baseline 9/9 green.**
- **Planned edits:** three tests assert on things this phase removes or replaces:
  - the `header canvas` (GridSnakes) in the print and reduced-motion tests
  - the section pill (`PILL`)
  - the hero CTA (`data-chat-cta`)
- Per the rule above, each gets its selector moved to the replacement when the purpose is unchanged: the
  running header for the pill, the cover's question box for the CTA. The canvas assertions are deleted with
  the canvas.

## 6. Suggested commit order

Every commit leaves the site runnable.

1. `docs(plans): add phase 8 redesign plan (assessment report)`
2. `feat(theme): report palette, Archivo + JetBrains Mono, system-default theme; pin /ops to its fonts`
3. `refactor(theme): retire gradient tokens and the unused colour-profile CSS`
4. `feat(home): cover page with subject block, executive summary and questions for the assessor`
5. `feat(home): experience as a findings register; projects with an evidence column; skills appendix; signature close`
6. `feat(home): running header replaces the section pill`
7. `feat(chat): ask-from-cover handoff (tj:open-chat detail.query)`
8. `feat(chat): the assessor panel`
9. `feat(articles): case studies as report appendices`
10. `feat(print): print the site as a report`
11. `test(ui): cover handoff, register layout`
12. `docs(design): DESIGN.md from the built world`

## 7. Implementation notes (2026-12-02)

### 7.1 Commits as landed

The order changed in two places:
- **Handoff first:** the chat handoff (commit 7) moved ahead of the cover, so the cover's question box works
  from the commit it lands in.
- **One homepage commit:** commits 4–6 became one, because they were a single rewrite of `App.tsx`.

Tests went in with the step they cover, not in a trailing `test(ui)` commit.

1. `docs(plans): record phase 8 review decisions (no headshot) and test-stage results`
2. `feat(theme): report palette, Archivo + JetBrains Mono, system-default theme; pin /ops to its fonts`
3. `refactor(theme): retire gradient tokens, the hero orbs and dot grid, and the unused colour-profile CSS`
4. `feat(chat): ask-from-page handoff (tj:open-chat detail.query), sent once the chat is idle`, with the
   T4 checks as tests
5. `fix(theme): register the colour tokens with Tailwind so variants, opacity modifiers and text-background work`
6. `feat(home): the homepage as an assessment report: …`, with the layout tests (T1, T5) and the T6 selector
   moves
7. `feat(chat): the assessor panel: …`
8. `feat(articles): case studies as report appendices: …`
9. `feat(print): print the site as a report …; the cover's rules draw in once`

### 7.2 Found while building

- **The tokens were never Tailwind colours.** `index.css` defined HSL triplets plus a hand-written utility
  list. So any class not on that list was silently a no-op:
  - `text-background`
  - every `hover:`/`focus:` colour variant
  - every opacity modifier, such as `bg-background/60`

  Commit 3 used `text-background`, so between commits 3 and 5 the chat's question text and the launcher's
  monogram were invisible. Commit 5 registers the tokens with `@theme inline`. That fixed it, and it made
  the old code's dead hover classes live.
- **`/ops` after the registration (T3):**
  - **The diff:** about 0.1% of pixels changed against the original baseline:
    - the login field's own `focus:border-primary/50` now applies (it never did before)
    - card borders shift by one colour level from colour-mix rounding
  - **Decision:** accepted as a latent fix. Neither change alters the dashboard's look.
  - **New baseline:** a second baseline (`process/scratch/phase-8/ops-baseline-v2/`) was taken. Every
    later commit diffs 0 px against it.
- **Section index jumping to Skills:** Skills is short and near the end, so jumping to it lands at the
  page bottom, where the scroll-spy's "at the bottom means Contact" rule overrode the reader's choice. A
  section picked from the index now stays current until the reader scrolls themselves (wheel, touch or a
  scroll key).
- **Tests and the dev server:** don't run a Vite dev server while `test:ui` runs. Two servers sharing the
  dependency cache made pages reload mid-test, and tests hung for minutes.
- **Archivo italic:** added (another variable woff2 pair). The case studies set italics in Timeline
  punchlines, the Manifesto quote and the audio transcripts. It loads only when italics render.
- **Spanish label:** a leftover `Explorar` label on the architecture-diagram CTA now reads `Explore`.

### 7.3 Departures from the plan's wording

- **Margin index on wide screens:**
  - **Homepage:** each section's h2 is its own side head, sticky in the margin column. There is no
    separate 2xl sidebar. The running header's dropdown is the index at every width.
  - **Appendices:** the contents list is the margin index, numbered A.1…
- **Evidence column:** `PROJECTS` has no public repo links, so the column holds "Appendix A/B: case
  study" (where one exists) and an "Ask TJ about it" button that hands TJ a question about that project.
- **The case-study kicker:** it used to be an eyebrow above the title, which the craft floor bans. It is
  now the Subject row of the appendix's document-control table, with the kicker text unchanged.
- **New UI copy, for Taher's review:**
  - **Cover hint:** "TJ is Taher's AI. It answers from this record, by text or voice."
  - **Chat panel:** title "TJ, the assessor", subtitle "Taher's AI. Answers from this record."
  - **Assessor row:** "TJ, the AI on this record"
  - **Signature:** "Signed,"
  - **Appendix footer link:** "Back to the assessment report"

  None of this adds a claim about Taher. It's all labels for the report form.
- **Chat quick prompts:** they now come from `src/chat-prompts.ts`, shared with the cover. The chips'
  labels and icons were dropped; the full questions show as numbered rows Q1–Q4.

### 7.4 Known gaps

- **Print:** Chrome does not fully honour `break-inside: avoid` on the grid sections, so the Skills table
  can still split its last row onto the next page.
- **Phone launcher:** on a phone the chat launcher can sit over case-study text near the bottom-right. This
  isn't new.

### 7.5 Finish review (2026-12-02)

- **Setup:**
  - The shipped finish reviewer ran against the direction contract. There was no comp, because the build
    was code-led.
  - It ran on a staged capture set in `cv-ui/.impeccable/review/` (git-ignored), made by
    `process/scratch/phase-8/review-captures.mjs`. The set covered light, dark, both widths, the fold, the
    assessor panel, the handoff, and print PDFs rendered under dark emulation.
- **Verdict:** ship after fixes.
- **Persistence:** pass. Seed `81040e79ee365598` verified.
- **Fidelity:** the type, material, light ground, running header, cover parts, register, appendix furniture
  and print margin boxes all match the contract. The fixes:

| # | Finding | Outcome |
|---|---|---|
| 1 | Appendix key figures were the hero-metric template (big numbers over small labels) | **Fixed.** `MetricsGrid` is now a ruled Measure, Value, Note register at body scale. |
| 2 | The running header's "1 / 6" counted sections as pages, while print says "Page 1 of 5" | **Fixed.** It reads "§ 1 of 6" (screen readers hear "Section 1 of 6"). Page counts live only in print. |
| 3 | Print left the second engagement's header and table head at the foot of page 2 | **Fixed.** The header, table head and first finding travel together, and the print side heads got smaller. Verified in a re-rendered PDF. |
| 4 | The visitor's question is a solid-ink, right-aligned block | **Declined: by design.** §4 Step 3 specifies "visitor messages as quoted questions (solid fill, AA contrast)", the fix for the critique's low-contrast bubble. Raised with Taher as an open question. |
| 5 | The signature close repeated the cover rather than signing off | **Fixed.** It now has a signature rule above the typed name and an issue line (`Issued … · Rev …`). On a phone the contact links wrap as a pair. |
| 6 | The running header changed height when scrolled | **False positive.** Measured at 44px both at the top and when scrolled; the difference came from capture scaling. |

- **Ceiling notes, not fixes:** see §7.3 for the margin-index departure. The cover's draw-in stays the
  single motion moment.

### 7.6 DESIGN.md, follow-ups, open question

- **DESIGN.md:** the shipped documenter wrote `cv-ui/DESIGN.md` and `cv-ui/.impeccable/design.json` from
  the built code, so it records what shipped, not what was intended. Two corrections to the record:
  - **Side-head cutoff:** the side heads give way at 768px (`md`), not the 720px of the T1 sketch.
  - **Hash-target flash:** the documenter flagged `.hash-highlight` (a rounded blue glow when TJ's evidence
    reference jumps to a section) as a fork leftover. It is now a square selection-tint flash.
- **Follow-ups:** fork leftovers that the world forbids. They are unused or off the main path, so they
  were left alone:
  - the rounded annotation badges and `rounded-md` overlay buttons in `content-types.tsx` (DiagramZoom,
    the code-copy button)
  - the `bg-primary/10` chips and the `bg-primary` download buttons in `components.tsx` (`CopyButton`,
    `InlineWorkflowDownload`, `DownloadAllButton`, none used by either case study)
  - the unused `#FFDD00` "bmc" TOC CTA variant
  - the gold, success and tool utilities, which only `/ops` uses
- **Open question for Taher:** finish-review fix 4. Should the visitor's question in the assessor panel
  stay a solid-ink block, as this plan specified? Or should it become a left-aligned quoted line with a
  mono "Q" marker, as the reviewer argues? The reviewer's case is that the right-aligned block reads as a
  generic chat bubble inside an otherwise ruled report panel.
- **Removed after DESIGN.md landed:** the unused `.badge` pill class, and the chat scrollbar thumb's 3px
  radius. Both had been flagged against DESIGN.md's flat, 0px world.
- **Untracked by design:** the detector ignore configs (`.impeccable/config.json` at the repo root and in
  `cv-ui/`), which scope a few ignores to `cv-ui/src/index.css`: the `/ops`-only Space Grotesk and DM Sans faces, and
  the documented 0.875rem text floor. They also hold a scratch-sketch ignore, and the review
  captures in `cv-ui/.impeccable/review/` (which that folder's own `.gitignore` excludes).
