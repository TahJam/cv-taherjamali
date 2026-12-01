# UI Overhaul — Homepage

**Status:** Steps 1–4 done, including the eval-count update (2026-12-01; see §5). Step 5 (the redesign) is next and needs the user. The Test stage corrected the critique's blank-sections finding (§1.3).
**Goal:** fix the homepage's usability problems, then redesign its look around the tagline's thesis ("systems
that watch themselves"). The look today is still the template inherited from the santifer.io fork.
**Source:** the Impeccable critique of `cv-ui/src/App.tsx` on 2026-12-01 scored 18/32 (Acceptable):
3 P1 and 2 P2 issues, plus about a dozen minor ones. The snapshot is at
`cv-ui/.impeccable/critique/2026-12-01T15-58-19Z__src-app-tsx.md` (git-ignored).
`/impeccable polish` reads it as its list of things to fix.

**Decisions already made with the user (2026-12-01):**
- Fix usability bugs first.
- Then redesign around the thesis. Do not just tidy the current look.
- Scope is everything, including the minor items.

**Consequence:** anything that only exists because of the current look is not fixed on its own. The redesign
(step 5) replaces it. That covers:
- the cyan→purple gradient, including its 1.61:1 light-mode contrast
- the 2.5:1 white "TJ" on the cyan chat button
- Space Grotesk
- the orbs, the verified badge and GridSnakes
- the `bg-muted/30` section tints
- the icon-in-a-square section headings
- the 26-tag Skills wall
- the cut-out fringe on the headshot

Steps 1–4 fix structure and behaviour, so their results carry over into the redesign.

---

## 1. What Investigate found

### 1.1 Section menu (critique P1)
- `HomeToc` (`App.tsx:179-313`) renders the sidebar only at `2xl` (≥1536px). Below that it renders a
  floating button at `fixed bottom-6 right-6 z-40` (`App.tsx:296`).
- The chat launcher sits at the same corner (`FloatingChat.tsx:558-561`: `bottom/right max(1.5rem, …)`,
  `z-50`, 56px). It completely covers the menu button. Playwright clicks report "intercepted by Open chat
  with TJ".
- **Moving the sidebar down to `xl` doesn't work.** At 1280px it starts at `left: max(1rem, 50%-46rem)` =
  16px and is 192px wide. The `max-w-5xl` content column starts at about 152px, so they overlap. The `2xl`
  threshold is correct; the fallback trigger is the problem.
- The popover (`App.tsx:301-307`) has no Escape handler, no `aria-expanded`, and no focus management.
- **There's already a pattern for this.** `GlobalNav` puts a breadcrumb pill at `fixed top-4 left-16 xl:left-6`
  on article routes (`h-10 rounded-full bg-card/90 backdrop-blur-md border shadow-lg`). The homepage has no
  pill, so the top-left corner is free there.

### 1.2 Rotating headline (critique P1)
- `useTypewriterRotation` (`App.tsx:134-166`) rewrites the h1's first line forever. Nothing in `App.tsx`
  checks reduced-motion: there is no `MotionConfig` or `useReducedMotion` anywhere in `src/` outside the
  voice orb.
- The blinking caret (`App.tsx:450`) uses the `blink` animation with no reduced-motion override.
- `PROFILE.title` already exists and `useHomeSeo` uses it for the page title.

### 1.3 "Blank sections": the critique's diagnosis was wrong (corrected in the Test stage)
- **What the critique said:** `AnimatedSection` (`App.tsx:318-361`) leaves sections at `opacity: 0` until
  they scroll in, so full-page captures and print lose Education and Skills.
- **What the Test stage measured (2026-12-01):** every section heading has computed `opacity: 1` on load and
  after a partial scroll. The reveal never hides anything.
- **The real cause of the blank capture** is `content-visibility: auto` on `#experience`, `#projects`,
  `#education` and `#tech` (`App.tsx:496/530/564/580`). Chrome skips rendering sections far from the
  viewport, and a Playwright/`impeccable shot` full-page screenshot doesn't make them render.
  `#contact` has no `content-visibility` and always renders.
- **Real print is fine.** `page.pdf()` → `pdftotext` contains "Education", "Skills & Stack" and
  "Let's talk".
- **What print actually gets wrong:** the fixed chrome prints too. The theme toggle sits top-right and the
  "TJ" launcher sits mid-page in the PDF, and there are no print styles at all.
- **Decision:**
  - Keep `content-visibility` (it's a real rendering win on a long page). Full-page screenshot tools are
    the only casualty, and they aren't users.
  - Add a small print stylesheet instead.
  - The reveal itself needs nothing beyond the `MotionConfig` in 1d.

### 1.4 Skip link (critique persona: Sam)
- The skip link (`App.tsx:388-393`) targets `#main-content`, which is the hero `<header>` (`App.tsx:398`),
  the very next element, so it skips nothing.
- The only thing worth skipping is the theme toggle, and `GlobalNav` renders that *before* `<App>`
  (`main.tsx` render order: `ConditionalNav` → `PageTransition` → routes). The skip link therefore comes
  after the thing it should skip.
- Article routes have no skip link at all.

### 1.5 Chat errors (critique H9)
- `FloatingChat.tsx` has two failure paths: the stream ends with no text (`:490-502`), or the fetch throws
  (`:504-527`).
- Both replace the pending assistant bubble with the plain string `CHAT_STRINGS.error`, "Error sending.
  Please try again." (`:31`).
- There is no retry and no way to reach Taher. The visitor has to retype the question. The contact CTA
  exists (`contactCtaTitle`, `email`) but isn't offered here.

### 1.6 Contact path, hero copy, data drift (critique P2 and minor)
- **Contact options:**
  - The only contact options are `mailto:` (`App.tsx:460`, `:618`) and LinkedIn.
  - There is no résumé PDF in `public/` and no copy-email option.
  - The location chip (`App.tsx:485`) is a non-interactive `span` styled like the link pills.
- **Availability** ("Open to senior … roles") appears only in the footer (`App.tsx:612`).
- **Hero layout:**
  - The summary is 74 words. At 390px it pushes the contact row to the bottom edge, where the fixed chat
    launcher covers the LinkedIn pill.
  - This is a hero-layout problem, so step 2 fixes it as part of the hero restructure, not by moving the
    launcher.
- **Data:**
  - `cv-data.ts:110` says "56-case eval suite (98% pass)". CLAUDE.md documents 67 cases. Check this
    against `cv-chat-service/evals/datasets/` and `api/ops/_eval-results.json` before changing it.
  - `cv-data.ts:74` packs employer, client and team into one line: "Siri Info Solutions, Client: Apple —
    SAP Business Technology Platform (BTP) Team". The current role has no location.
  - Date formats are mixed ("2024 – Present" vs "Nov 2022 – Aug 2023").
- **Content rule:** CLAUDE.md's content-sensitivity rule allows naming Apple and SAP BTP. Any rewording of
  factual copy goes to the user first.

### 1.7 Assets
- `public/headshot.png` is 1013×1241 and 1.46 MB.
- The hero shows it at 192px (384px on 2x screens).
- `headshot-sm.webp` (96×96) exists for the article bylines.
- `App.tsx:419` has a commented-out `<source>` pointing to a `/headshot.webp` that doesn't exist.

### 1.8 Tooling
- `cv-ui` has `playwright` as a devDependency but no test runner or test script. It has
  `validate-llms-txt` and `validate-articles` (tsx scripts).
- Scratch work goes in `process/scratch/ui-overhaul/` (git-ignored).

---

## 2. Plan

### Step 1: `/impeccable harden` (behaviour; carries over into the redesign)

**1a. Section menu below 2xl becomes a top-left "current section" pill.**
- Replace the bottom-right floating button with a pill at `fixed top-4 left-6`. It uses the same shape and
  material as `GlobalNav`'s breadcrumb.
- It shows the active section's label (for example "Experience ▾"). That also fixes heuristic 1: the
  visitor can see where they are.
- Clicking it opens the existing `tocNav` in a dropdown below it.
- The pill appears after scrolling past the hero, the same rule as today.
- **Accessibility:**
  - `aria-expanded` and `aria-controls`
  - Escape and backdrop click close it
  - focus moves into the list when it opens and back to the pill when it closes
- The `2xl` sidebar stays as it is (see §1.1 for why not `xl`).
- The chat launcher keeps the bottom-right corner to itself.

**1b. Skip link moves to `main.tsx`.**
- It becomes the first focusable element, before `ConditionalNav`.
- It targets a `<div id="main-content" tabIndex={-1}>` wrapper around `PageTransition`, so it skips the
  theme toggle and works on every route.
- Remove `id="main-content"` from the hero `<header>`.

**1c. Print stylesheet** (replaces the original "reveal hides content" fix; see §1.3).
- `@media print` hides the fixed chrome: the theme toggle, the chat launcher and panel, the section pill and
  sidebar, and the skip link. Mark each with a `data-print-hide` attribute.
- Force `content-visibility: visible` as a belt-and-braces measure.
- Drop the decorative hero layers (canvas, orbs).

**1d. Reduced-motion across the homepage.**
- Wrap the app in `<MotionConfig reducedMotion="user">` in `main.tsx`. That covers every motion transform,
  including the chat pulse ring and the TOC dot pulse.
- `GridSnakes` doesn't start its interval when `prefers-reduced-motion: reduce` matches.
- The hero caret's `blink` animation gets a reduced-motion override.
- (The typewriter itself is removed in step 2.)

**1e. Chat failure gets a way forward.**
- Failed assistant messages carry `{ failed: true, retryQuery }`.
- The bubble shows:
  - the error text
  - a "Try again" button that re-sends the same question without retyping
  - a "or email Taher" `mailto:` link, using the existing `CHAT_STRINGS.email`
- Same for the offline variant.
- The retry removes the failed message pair before re-sending, so the history the API sees stays clean.

### Step 2: `/impeccable clarify` (hero and copy)

- **Static h1.**
  - Remove `useTypewriterRotation`, `HERO_ROLES` and the caret.
  - The h1 becomes the tagline. A plain-text line above it gives the role (`PROFILE.title`). Screen
    readers get one stable heading.
- **Hero call to action.**
  - Primary: email, with a copy-to-clipboard button next to it that confirms "Copied".
  - Secondary: "Ask my AI about my work →", which opens the chat.
  - Then GitHub and LinkedIn, toned down.
  - Location becomes plain text, not a pill.
  - Expose an `openChat()` from `FloatingChat` through a tiny event (`window.dispatchEvent(new
    CustomEvent('tj:open-chat'))`), so `App` doesn't import the widget.
- **Availability line.** "Open to senior software engineering, ML, and AI/agent roles" moves into the hero.
  The footer keeps its CTA.
- **Shorter hero summary.** Target ≤ 40 words, so the contact row clears the fold at 390px. This also fixes
  the launcher covering LinkedIn. The new wording goes to the user before it lands.
- **Chat launcher label.**
  - Change `aria-label` to "Ask TJ, Taher's AI, about his work".
  - Add a visible tooltip/label on first view (desktop) so it doesn't read as a live human chat.
  - Drop the green "online" dot.
- **Résumé download.**
  - A "Résumé (PDF)" link in the hero and the footer, pointing to `/resume.pdf`.
  - **Blocked on the user providing the PDF.** Until then the link isn't rendered: it's gated on a
    `PROFILE.resumeUrl` field being set.
- **Data fixes.**
  - Eval count and pass rate checked against the real suite (§1.6).
  - One date format, "MMM YYYY – MMM YYYY / Present", which means asking the user for the 2024 start
    month.
  - Experience company line split into an employer/client structure (for example "Apple · SAP BTP team"
    as the main line, with "via Siri Info Solutions" smaller).
  - The current role gets a location.
  - **All factual copy changes go to the user before they're committed.**

### Step 3: `/impeccable animate` (remaining motion)
- Check each motion the redesign keeps against reduced-motion after steps 1d and 2.
- Make sure no infinite animation runs that isn't tied to a state: the chat pulse ring becomes a one-time
  first-load hint, not an infinite loop.
- Small step; it may fold into step 1 if nothing is left.

### Step 4: `/impeccable optimize` (hero image)
- Generate `public/headshot.webp` at 480×480 (center crop of the 1013×1241 source) with `cwebp`.
- Re-enable the `<source>` at `App.tsx:419`.
- Keep the PNG as the fallback, re-exported at 480×480.
- Target: hero image well under 60 KB.

### Step 5: `/impeccable shape` → redesign (needs the user)
1. `/impeccable init` interview → `cv-ui/PRODUCT.md`: audience, the thesis, tone, and anti-references.
   The cyan/purple AI-portfolio kit goes on the anti-reference list.
2. `shape` / new-work picks a visual direction built around monitoring and self-verification (traces,
   status, checks). The user approves it before any build.
3. The redesign replaces everything listed under *Consequence* above, plus the minor layout items:
   - the orphan third project card, and the LangChain card with no link
   - the lone Education card
   - the footer that repeats the hero links and ends at "© 2026"
   - the hard edge where the hero gradient ends
   - the `.badge` 13px override on project tags
   - the low-contrast user chat bubble
   - Projects vs Experience order (open question from the critique)
4. **This step gets its own plan file once the direction is chosen.** It touches the global theme
   (`index.css` tokens), so the case-study pages and `/ops` are affected too. Their scope gets decided
   there.
5. `/impeccable document` writes `DESIGN.md` from the result.

### Step 6: `/impeccable polish` + re-critique
- Final pass against the saved critique.
- Then `/impeccable critique` again to compare against 18/32.

---

## 3. Test (before implementing each step)

A scratch Playwright harness in `process/scratch/ui-overhaul/`, run against the Vite dev server at
1440×900 and 390×844, dark and light:

| # | Risk | Check |
|---|---|---|
| T1 | The new section pill collides with something at the top-left on the homepage (theme toggle, hero) | Its bounding box doesn't intersect the theme toggle or the chat launcher; `elementFromPoint` at its centre is the pill itself |
| T2 | Escape and focus handling | Open → Escape → closed and `document.activeElement` is the pill; Tab while open stays in the list |
| T3 | Skip link | The first Tab focuses "Skip to content"; Enter + Tab lands on the first hero link, not the theme toggle; same on `/building-this-site` |
| T4 | Content under reduced-motion and print | `reducedMotion: 'reduce'`: no below-fold heading at opacity 0 (passed at baseline, kept as a regression guard). `emulateMedia({ media: 'print' })`: theme toggle and chat launcher not visible |
| T5 | `MotionConfig reducedMotion="user"` actually stops the pulse ring and keeps the hero entrance from moving | Sample transforms on the launcher ring over 3s under reduced-motion |
| T6 | Chat retry | Route `/api/chat` to a 500, then send → error bubble with "Try again" and an email link → route to a fake SSE success → click retry → one user message, one assistant answer, no duplicates |
| T7 (step 2) | Static h1 | h1 text identical across 6s of samples |
| T8 (step 2) | Hero fits at 390px | The contact row's bottom is above the launcher's top, or doesn't overlap it, on first load |

**After implementation, these become a proper test.** Add `cv-ui/tests/homepage-ui.test.mjs`
(`node:test` + the existing `playwright` dependency, starting Vite programmatically) and an
`npm run test:ui` script. Same pattern as `cv-chat-service`'s `test:articles`: no API keys, and the
chat is mocked through route interception.

---

## 4. Suggested commit order

Every commit leaves the site runnable.

1. `docs(plans): add UI overhaul plan from the homepage critique`
2. `fix(home): move the section menu to a top-left current-section pill that never sits under the chat button`
3. `fix(a11y): make the skip link global and first in tab order`
4. `fix(print): hide floating chrome and decorative hero layers when printing`
5. `fix(motion): honor reduced motion across the app via MotionConfig and the hero canvas`
6. `feat(chat): offer retry and an email fallback when a message fails`
7. `test(ui): add homepage UI checks (section pill, skip link, print, motion, chat retry)`
8. Step 2 commits (static h1; hero CTA restructure + open-chat event; launcher label; data fixes; résumé
   link once the PDF exists)
9. `perf(home): serve a 480px WebP headshot`
10. Step 5 gets its own plan and commit order.

---

## 5. Implementation notes

### Step 1 (done 2026-12-01)

**Commits:** `f7eb585` (section pill), `121ea92` (skip link), `3d8252c` (print), `aafd0be` (motion),
`5ef1d07` (chat retry), plus the `test(ui)` commit. Each commit was typechecked on its own staged snapshot.

**What landed vs the plan:**
- **1a.** As planned. The pill's accessible name is "Section: <label>", using an sr-only prefix, and the
  active item in the list carries `aria-current="location"`. The backdrop lost its `backdrop-blur`, which
  was decoration.
- **1b.** As planned. The skip link is handled in JS (`preventDefault`, then focus and scroll) so it never
  becomes a router hash change. `PageTransition`'s hash handler would otherwise run on the page wrapper.
- **1c.** Replaced by a print stylesheet after the Test stage (§1.3). The `[data-print-hide]` attribute is
  on:
  - the skip link
  - the `GlobalNav` breadcrumb and theme toggle
  - the section pill, menu and sidebar
  - the chat launcher and panel
  - the hero canvas and orbs

  `section[id]` gets `content-visibility: visible` in print.
- **1d.**
  - Added `MotionConfig reducedMotion="user"` in `main.tsx`.
  - GridSnakes never starts its interval under reduced motion.
  - The orbs and the caret get `motion-reduce:animate-none`.
  - **One thing the plan missed:** `MotionConfig` only disables *transform* animations, so the launcher's
    pulse ring would still loop its opacity. It isn't rendered at all under reduced motion
    (`useReducedMotion()`).
- **1e.**
  - `Message.failed` marks the bubble.
  - `historyForApi()` drops each failed reply and its question from what's sent. The old code sent the
    error string as an assistant turn.
  - `sendMessage(text, baseHistory)` drives the retry.
  - New copy: "That message didn't go through." with "Try again" and "Email Taher instead".

**Lint:** `main.tsx` gains one more `react-refresh/only-export-components` error (`SkipLink`), the same
error the file's existing local components (`ConditionalNav`, `ConditionalChat`, `NotFound`) already raise.
No other new lint findings.

**Tests:** `cv-ui/tests/homepage-ui.test.mjs`, run with `npm run test:ui --workspace=cv-ui`. It uses
`node:test` and Playwright and starts its own Vite server on a free port, with the chat mocked. 7 tests,
all passing. They were adapted from `process/scratch/ui-overhaul/check.mjs`, which failed 8 of 10 checks
against the pre-step-1 code.

**Not addressed in step 1:** the chat launcher still covers the LinkedIn pill on a phone's first viewport.
That's left for step 2's hero restructure (§1.6), as planned.

### Step 2 (done 2026-12-01, except the eval count)

**Commits:** `72029a3` (hero), `39b60d3` (chat launcher), `b8180a1` (role line and dates).

**Copy decisions made with the user:**
- **Summary:** the flagship-led 36-word version.
- **Role line:** employer first, tidied: "Siri Info Solutions · Client: Apple (SAP BTP team)".
- **Dates:** year only ("2022 – 2023", "2024 – Present").
- **Location:** the current role now has "Austin, TX".
- **Eval count:** re-run the evals, then update the number. Blocked; see below.

**What landed:**
- **Headline:** the h1 is the tagline. Above it, a plain line gives the name and `PROFILE.title`. The typewriter
  (`useTypewriterRotation`, `HERO_ROLES`) and its caret are gone, and so is the gradient text on the h1.
- **Availability:** `PROFILE.availability` shows in the hero and the footer.
- **SEO:** the meta description is now whole sentences of the summary (`seoDescription()`), not a slice cut
  mid-word.
- **Contact row:**
  - First line: the email button, a copy-email button (`aria-live` confirmation), and "Ask my AI about my
    work". That last one dispatches `tj:open-chat`, which `FloatingChat` listens for.
  - Second line, quieter: GitHub, LinkedIn, location as plain text, and the résumé when it exists.
- **Résumé:** gated on `PROFILE.resumeUrl`, which is currently `null`. Set it to `'/resume.pdf'` once the
  file is in `cv-ui/public/`.
- **Launcher:**
  - accessible name "Ask TJ, Taher's AI, about his work"
  - a hover/focus tooltip with the same text at `sm` and up
  - no green "online" dot
- **Phone hero:**
  - The launcher is hidden while the hero's `[data-chat-cta]` button is on screen. The hero button does the
    same job, and this is what finally clears the critique's "launcher covers LinkedIn" problem.
  - The launcher starts hidden until measured, and `useIsMobile` reads the width up front, so it never
    flashes in.
  - Pages without a CTA show it as before (checked on both case studies and the 404).
  - The avatar is 112px below `sm`.
- **Tests:** 2 more in `homepage-ui.test.mjs`, 9 in total, all passing:
  - the h1 stays the same across 4s
  - on a phone, no launcher shows while the hero CTA is visible, the CTA opens the chat, and the launcher
    comes back after scrolling

**Eval re-run: blocked by an outage, not by content.** `npm run evals` against the local adapter scored
51/67 (76%). The failures are almost all RAG, source-badge and voice cases, including simple home-content
questions.
- **Root cause:** `searchDocuments()` → Supabase fails in about 6 ms with `fetch failed`. The
  `SUPABASE_URL` host in `cv-chat-service/.env.local` no longer resolves in DNS. Embedding (Gemini) works.
- **Effect:** every search returns "Search unavailable" / "No relevant content found."
- **If production uses the same project,** the live chatbot is answering without RAG.
- **Decision:** that number measures the outage, so it was not published. The site keeps "56-case (98%)"
  (the last valid run, 9 Sep) until Supabase is restored, the suite re-runs, and the four places that cite
  it are updated:
  - `cv-data.ts`
  - `digital-cv-content.ts` (3 spots)
  - `llms.txt`
  - the `api/ops/_eval-results.json` snapshot

  Then `rag:sync`.

**Also found: Langfuse v3 ingestion is gone.** Every trace write from the `langfuse` JS SDK gets HTTP 410
`LANGFUSE_V3_API_REMOVED`. Langfuse Cloud switched off v3 trace and observation ingestion on 2026-11-19;
traces now have to go through the newer OpenTelemetry-based SDK. Prompt fetches still work: the persona and
boundary evals passed with the production prompt.
- **Effect:** new traces aren't recorded, so `/ops` trace data, the online-scoring cron and `voice-trace`
  have probably had no new data since then.
- **Scope:** this is outside the UI overhaul, so it needs its own plan.

### Steps 3 and 4 (done 2026-12-01)

**Step 3, motion (`674427f`).** Most of this step had already landed in step 1d. What was left was the
launcher's pulse ring, which looped forever for everyone without reduced motion.
- **Change:** it's now a short hint, two ripples starting 1.2s after the launcher appears, ending at
  opacity 0.
- **Under reduced motion:** still not rendered.
- **Remaining infinite animations:** the hero orbs and GridSnakes, under normal motion only. Both are
  decoration that the redesign (step 5) removes or replaces, so they weren't touched.

**Step 4, headshot (`6eae018`).**
- `public/headshot.webp` is 480×480, cwebp q82, with alpha kept: **31 KB**.
- It's a centre crop of the 1013×1241 source, the same framing `object-cover` produced before.
- `public/headshot.png` was re-exported at 480×480 (286 KB) as the `<picture>` fallback.
- The 1013×1241 master is still in git history (before `6eae018`).
- Verified: the browser loads `headshot.webp` (`currentSrc`), and nothing else references the PNG.

### Eval-count update (done 2026-12-01)

**Supabase was paused, not deleted.** The user resumed the project. A check confirmed all three sources
were still stored (home, digital-cv and career-ops), and every chunk in a fresh `rag:export` had a match
in `documents`.

**Re-run result: 62/67 (93%).**
- **Perfect categories:** boundaries, factual, persona, quality, safety and source badges.
- **The 5 failures are genuine answer-quality misses, not infrastructure:**
  - `multi-no-repeat`: the follow-up answer repeats the previous one.
  - `retrieval-pentest-detail`: the detail answer leaves out the expected terms.
  - `no-rag-greeting`: TJ calls RAG on "Hello".
  - `voice-content-reliability` and `voice-grounding-invented`: the voice retrieval checks.
- They're worth a separate eval-quality pass. They don't block the overhaul.

**Updated in one commit:**
- `cv-data.ts`
- `registry.ts` (SEO description)
- `digital-cv-content.ts` (summary, intro, hero metric, evals section)
- `llms.txt`
- `ARTICLE_KEYWORDS['digital-cv']` (`56-case` → `67-case`)
- the `retrieval-site-evals` assertions in `rag.json`
- the `/ops` snapshot (`embed-evals.ts`)

**Then:**
- **`rag:sync`:** digital-cv and home were re-embedded; career-ops was unchanged.
- **Verified live against the local adapter:** TJ answers "67 cases … 62 of 67, so 93%" with a home source.
- **`test:articles`:** 17/17.
