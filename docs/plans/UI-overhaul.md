# UI Overhaul — Homepage

**Status:** Plan written (2026-12-01). Step 1 is next.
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

### 1.3 Scroll reveal can leave content invisible (critique P2)
- `AnimatedSection` (`App.tsx:318-361`) animates any section to `opacity: 0, y: 40` once the
  IntersectionObserver reports it out of view. It stays that way until it scrolls in.
- **Effects:**
  - Full-page captures show Education and Skills blank.
  - Print and "Save as PDF" have the same problem: there is no `@media print` anywhere in `index.css`.
  - Reduced-motion users still get the 40px slide.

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

**1c. Scroll reveal never hides content when it shouldn't.**
- `AnimatedSection` uses motion's `useReducedMotion()`. With reduced-motion on, it never animates to
  `opacity: 0`.
- Add a `data-reveal` attribute.
- Add `@media print { [data-reveal] { opacity: 1 !important; transform: none !important } }` to
  `index.css`. A stylesheet `!important` beats motion's non-important inline styles.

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
| T4 | Reveal under reduced-motion and print | `reducedMotion: 'reduce'`: every `[data-reveal]` has opacity 1 without scrolling. `emulateMedia({ media: 'print' })`: same |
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
4. `fix(home): keep scroll-reveal content visible under reduced motion and in print`
5. `fix(motion): honor reduced motion across the app via MotionConfig and the hero canvas`
6. `feat(chat): offer retry and an email fallback when a message fails`
7. `test(ui): add homepage UI checks (section pill, skip link, reveal, chat retry)`
8. Step 2 commits (static h1; hero CTA restructure + open-chat event; launcher label; data fixes; résumé
   link once the PDF exists)
9. `perf(home): serve a 480px WebP headshot`
10. Step 5 gets its own plan and commit order.
