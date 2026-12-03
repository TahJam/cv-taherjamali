# Phase 9 — Redesign: the Automated Light

**Status:** ✅ Done (2026-12-03). Approved 2026-12-02 (Taher accepted D1–D6 as recommended and added D7,
the headshot slot). Test stage and Implement done 2026-12-02 (§5.1, §7). Manual test passed 2026-12-03 after
one fix (§7.7).

**Goal:** replace the look inherited from the santifer.io fork (and the rejected phase 8 report look) with a
world that puts **TJ front and centre** and says outright that visitors can **talk to it by text or voice**.
Covers the homepage, both case studies and the chat panel. `/ops` keeps its own look.

**Where this comes from:**
- the rejected attempt and its lessons: `docs/plans/phase-8-redesign-assessment-report.md`
- product truth: `cv-ui/PRODUCT.md`
- the direction contract: `cv-ui/.impeccable/surfaces/src-app-tsx.md`

---

## 1. Decisions already made with Taher (2026-12-02)

- **Kept from phase 8:** TJ far more visible, with text and voice stated outright. Nothing else from the
  report world carries over (no ruled tables, bordered cells, caps labels or document furniture).
- **What the pre-phase-8 look had that the report lacked:** atmosphere and depth, room to breathe, some
  life and motion, and the feeling of a person rather than a form. All four are requirements here.
- **Headshot:** none today, but **keep a slot for one**. Taher is looking for a good photo, so the slot
  ships empty and turns on when a photo is set (D7).
- **How live TJ is on the first screen:** "let the sketch decide". Recommendation in D1 below.
- **Visual world:** **The Automated Light**, chosen on the decision page from two worlds, each sketched on
  real content. The other was "Lines Are Open", a call-in radio show on a red ON AIR ground. Six catalog
  challengers were declined, and four of them raised the chosen direction (see the contract).

### 1.1 The world in one paragraph

The automated lighthouse replaced its keeper with a light that keeps watch by itself. That is Taher's
tagline ("systems that watch themselves") as a place, and TJ is the light. The first screen is a night
sea. The tagline is in the sky. TJ's lamp sits on the horizon with its greeting in first person: "I'm TJ,
Taher's AI. Ask me anything about his work. Type it, or just say it out loud." The ask field and a
lamp-amber **Talk to TJ** button float on the sea. A slow beam sweeps from the lamp. Scrolling moves from
night into daylight (sea-fog paper, deep blue ink), where the CV reads as open text with no boxes. Lamp
amber means TJ and nothing else, so every amber thing on the site is a way to ask TJ.

### 1.2 The sketch

The sketches are in `process/scratch/phase-9/`: `lighthouse.html` is the chosen one, and `radio.html` is
the alternative. Screenshots are in `shots/`. Each shows the first screen and the Experience section on
real `cv-data.ts` content, at 1440×900 and 390×844.

What the sketch settled:
- **Desktop:** tagline, TJ's greeting, the field, Talk to TJ, three questions, and the
  role/employer/availability/contact line all fit in 900px.
- **Phone:** Talk to TJ becomes a full-width button under the field. Two suggested questions show, and
  the summary moves below the fold. The role line and contact links stay visible at 844px.
- **Experience:** no cards. Each role is a date column plus text, at a 66ch measure. Figures are set in
  semibold tabular numerals. An amber "Ask TJ how the pentesting agent decides which model to trust" line
  closes the role.
- **Docked TJ:** past the first screen, a "Talk to TJ · text or voice" pill with the lamp takes over the
  bottom-right corner.

---

## 2. What Investigate found

Phase 8 §2 still describes this branch, because `ui-overhaul` was rewound to before that build:
- **Tokens:** HSL tokens in `src/index.css`, registered with Tailwind since `1def58a`.
- **Gradients:** the cyan→purple gradient tokens are used in `App.tsx`, `FloatingChat.tsx` and the
  article blocks.
- **Dead CSS:** the `theme-*` scaffolding (about 150 lines) is unused.
- **Fonts:** Space Grotesk and DM Sans are self-hosted in `public/fonts/`.
- **Theme:** `<html class="dark">` is the hard default.
- **`/ops`:** isolated by its `!important` token overrides, but it inherits `font-display`/`font-sans`
  and reads `--primary`/`--accent` from JS for its charts.

New for this phase:
- **The chat owns all its state.** `FloatingChat.tsx` (1095 lines) holds `messages`, streaming, session
  persistence, the `tj:open-chat` handoff and `useVoiceMode()` inside one component. `main.tsx` renders
  it once via `ConditionalChat` on every non-`/ops` route.
- **Consequence for an inline first screen:** answering on the first screen means lifting that state
  into a shared provider. Otherwise there would be two conversations. See D1.
- **The voice levels already exist.** `useVoiceMode` exposes `getInputLevel()` / `getOutputLevel()`.
  `VoiceOrb` reads them today, so the lamp can be driven by TJ's real voice with no new audio code.
- **Removals:** the hero still carries the headshot, its glow ring and the verified badge
  (`App.tsx:445-480`), plus `GridSnakes`, two blurred orbs and the dot grid. All of it goes.
- **The handoff is in place:** `open-chat.ts` (`ab16ce7`) already sends a question exactly once, waiting
  while TJ is answering. Every "Ask TJ" line on the page can use it.

---

## 3. Decisions for this review

| # | Decision | Recommendation |
|---|---|---|
| D1 | Where TJ's answer appears when someone asks from the first screen: **(a)** in place, on the sea (the first screen becomes the conversation, and the docked panel continues it after scrolling) or **(b)** in the existing floating panel | **(a).** It is the strongest proof that TJ is real, and it is what the sketch promises. Do it by lifting the chat state into a `ChatProvider` shared by two shells, the first screen and the docked panel. That keeps one conversation, one stream, one voice session. Costs: a refactor of `FloatingChat.tsx`, plus new tests for both shells. (b) is the cheap fallback if the Test stage shows the refactor is risky. |
| D2 | Voice on the first screen | The **lamp is TJ's voice orb**: when you talk, the lamp listens and speaks in place, and the beam pulses with `getOutputLevel()`. `VoiceOrb` stays as the panel's version. |
| D3 | Theme | Night first screen and daylight body in the light scheme. Under the dark scheme the body stays at sea at night (deep blue paper), with the same amber rule. Follow the system preference, keep the toggle, and drop the hard `class="dark"` default. |
| D4 | Typefaces | **Bricolage Grotesque** for display and **Hanken Grotesk** for text, both variable and self-hosted. Neither is on the overused list. `/ops` stays pinned to its current fonts. Payload checked in T1. |
| D5 | Case studies | Same world: a short night band carries the title, the byline and an amber "Ask TJ about this build" line, and the article reads in daylight. Restyle the shared blocks (`articles/components.tsx`, `content-types.tsx`) to drop boxes and the side-stripe callout. The content stays untouched. |
| D6 | Removals | The current headshot files and their markup, the glow ring, the verified badge, `GridSnakes`, the orbs, the dot grid, the gradient tokens and utilities, and the unused `theme-*` CSS. |
| D7 | Headshot slot (added by Taher) | A `PROFILE.photo` field in `cv-data.ts`, `null` until a photo exists. It follows the `resumeUrl` pattern: while it is `null`, nothing renders (no empty circle in production). Two places, both about Taher the person, never next to TJ's lamp: a 64px round portrait beside the role/contact line at the bottom of the first screen (52px on a phone), and a larger one in the Contact close. The current `headshot.*` files go, because Taher is replacing that photo. See §4.1 for the brief. |

---

## 4. Plan

### Step 1 — World foundation
- **Tokens:** night, daylight and lamp tokens for both schemes, with values from T2.
- **Gradients:** retire the gradient tokens, mapping each use to a solid token.
- **Fonts:** add Bricolage and Hanken, preload the display face, and pin `/ops` to Space Grotesk / DM Sans.
- **Browser surfaces:** theme selection, caret, focus ring and underline offset.
- **Theme:** apply D3 in `index.html`'s pre-paint script.

### Step 2 — Chat state lifted (D1)
- **Start from the spike:** `process/scratch/phase-9/t4-spike.patch` (§5.1, T4).
- **Provider:** `ChatProvider` owns messages, streaming, session, voice and the `tj:open-chat` handoff.
  `send()` returns whether it sent; each shell keeps its own input text.
- **Panel:** `FloatingChat` becomes a thin docked shell over it. The existing `test:ui` chat tests pass
  untouched.
- **One behaviour change:** closing the panel no longer aborts the reply in flight, because the first
  screen may be showing it.
- **Lint:** fix the launcher's `setCtaInView` call inside an effect. It was always there, but hidden by
  the `eslint-disable` that moves out of this file.

### Step 3 — The first screen
- **Layout (from T9):** three rows (nav, sky, sea) that flow, not pieces pinned to a share of the screen
  height. The sky takes the spare height, and the horizon is the sky's bottom edge. Type and gaps scale
  with height (`min(5.6vw, 8vh)` for the tagline).
- **Sky:** the night sky with one beam. It is a wedge-shaped element clipped to the sky (T5), at the
  strength T2 measured (core alpha 0.2). Frozen under reduced motion, paused while the first screen is
  off screen.
- **Horizon:** TJ's lamp and greeting.
- **Sea:** the inline conversation (field, Ask, Talk to TJ, three questions, then streamed answers with
  RAG source badges).
- **Byline:** role, availability and contact.
- **Lamp as voice orb (D2, from T6):**
  - **Listening:** a ring closes in on the lamp with your voice level.
  - **Thinking:** a slow glow.
  - **Speaking:** the lamp swells with TJ's level, and the beam brightens up to its tested maximum.
  - **Transcript:** the live transcript replaces the greeting as a rolling caption, 2 lines (3 on a
    phone), so it can never climb into the tagline.
  - **Button:** "Talk to TJ" becomes "End voice".
- **Docked pill:** appears past the first screen.

### Step 4 — The homepage below the fold
- **Light:** the sky gives way to daylight.
- **Content:** Experience, Projects, Education, Skills and Contact as open text, with an amber "Ask TJ"
  line where a question is natural.
- **Section index:** `HomeToc` restyled.
- **Removals:** D6.
- **Photo slot:** D7, in the byline and the Contact close, gated on `PROFILE.photo`. With no photo the
  byline collapses to one column, and the contact links wrap on a phone (T8).

### Step 5 — Case studies (D5) and the chat panel in the world
- **Navigation:** the `GlobalNav` breadcrumb and `FloatingToc` restyled.

### 4.1 The photo brief (D7)

- **Crop:** head and shoulders, at least 800×800, served as WebP at 128px and 256px for the round slots.
- **Light:** natural or evening light suits the night ground. A busy background or a hard studio flash
  fights the sky.
- **To turn it on:** drop the file in `public/` and set `PROFILE.photo`. No other code change.

### Step 6 — Print, finish
- **Print:** the print stylesheet keeps the CV printable in daylight colours.
- **Finish:**
  - `impeccable detect`
  - first-viewport captures
  - the shipped finish reviewer against the contract and the chosen sketch
  - the documenter writes `cv-ui/DESIGN.md`

---

## 5. Test (before implementing)

Scratch work goes in `process/scratch/phase-9/`.

| # | Risk | Check |
|---|---|---|
| T1 | Fonts render and stay light | self-hosted variable woff2 at 1440 and 390; payload compared with today's 85 KB |
| T2 | AA contrast in both schemes, including text over the sky gradient at its lightest point (the summary and byline) and amber text on daylight | computed contrast table |
| T3 | `/ops` unchanged | phase 8's `t3-ops-shots.mjs` baseline and compare, 0 px |
| T4 | D1 is safe: one conversation shared by two shells, a question asked on the first screen continuing in the docked panel, and voice started in one shell not double-starting in the other | a spike of `ChatProvider` against the mocked `/api/chat`, run with the existing `homepage-ui.test.mjs` |
| T5 | The beam costs nothing noticeable | one composited layer (transform only), with a trace on a throttled CPU |
| T6 | The lamp reads as a voice orb | a spike driving the lamp from a fake level source |
| T7 | The existing `test:ui` suite keeps passing | selectors moved only where an element's purpose is unchanged |
| T8 | The photo slot renders nothing while `PROFILE.photo` is null, and fits the byline at 390 and 1440 when set | the sketch's placeholder ring (`lighthouse.html`), plus a `test:ui` check for both states |
| T9 (added) | The first screen holds together at common screen sizes, not just the 1440×900 it was drawn at | overlap and fold check at 10 viewports from 360×740 to 1920×1080 |

### 5.1 Test results (2026-12-02)

Scratch work is in `process/scratch/phase-9/`:
- `lighthouse.html`: the sketch, now carrying every fix below
- `lighthouse-v1-absolute.html`: the sketch as Taher chose it
- `t2-contrast.mjs`, `t5-beam-perf.mjs`, `t6-voice-shots.mjs`, `t8-photo.mjs`, `t9-viewports.mjs`
- `t3-ops-shots.mjs`, `t4-shared.test.mjs`, `t4-spike.patch`
- `shots/`

**T1, fonts: pass.**
- **Payload (latin):** Bricolage Grotesque 41 KB + Hanken Grotesk 35 KB = 76 KB, against 85 KB today.
  Hanken italic (36 KB) loads only where italics render.
- **Rendering:** both variable files render every weight used, at 1440 and 390.

**T2, contrast: pass after fixes. 0 of 172 text runs below AA,** in both schemes.
- **How it was measured:** `t2-contrast.mjs` scores every text run against the worst pixel actually
  behind it, with the beam swept through 24 angles. It also runs with voice listening, thinking, and
  speaking at full volume.
- **First run: 28 failures, almost all from the beam.**
  - At full strength it lit up whatever text it passed.
  - The lamp's glow sat right behind TJ's greeting.
  - Its reflection on the sea took the suggested questions, the field placeholder and the contact links
    below AA.
- **Fixes:**
  - The beam lights the sky only (clipped at the horizon), with a dimmer core (0.2 alpha).
  - The lamp's glow shrank from a 900px to a 360px circle.
  - The summary lifted to `#d2dce4`, the placeholder to `#9fb2c1`, and the phone greeting to 1.5rem so
    it counts as large text.
  - Voice states:
    - only the lamp swells (its glow stays fixed)
    - the status label uses the bright text colour
    - the caption is one step lighter (`#ffe3b3`)
- **Tightest pair:** TJ's greeting at 3.27:1 against a 3:1 bar, where it sits on the bright band just above
  the horizon.
- **Trade-off for Taher:** the beam now reads as a soft shaft, most visible in motion. It is subtler than in
  the sketch he chose.

**T3, `/ops`: harness ready.** A fresh baseline is in `phase-9/ops-baseline/`, and a re-run on the
unchanged tree differs by 0 px on all four captures.

**T4, shared conversation: pass.**
- **The spike:** `t4-spike.patch` contains:
  - `src/chat/ChatProvider.tsx`, the conversation moved verbatim out of `FloatingChat`
  - `FloatingChat` rewired to it
  - a bare `HeroChat` shell on the first screen
- **Results:**
  - The 13 existing `test:ui` tests pass untouched.
  - The new `t4-shared.test.mjs` passes 6/6:
    - asked on the first screen, shown in the panel
    - asked in the panel, shown on the first screen, with the history carried
    - neither shell can send over a streaming reply, and the handoff still sends once
    - a reload restores both shells
    - one voice session whichever shell starts it (one `/api/voice-token` call, the other shell mirrors
      it)
    - closing the panel doesn't kill the first screen's answer
- **The last check failed first:** closing the panel aborted the reply in flight. That's correct with one
  shell and wrong with two, so the build drops the abort (Step 2).
- **Lint:** the moved `eslint-disable` uncovered an old effect pattern in `FloatingChat` (Step 2). The
  spike was reverted after saving the patch, and the patch re-applies cleanly.

**T5, beam cost: pass with a wedge, not the sketch's square.** Measured with `t5-beam-perf.mjs`.
- **The square:** the sketch's 320vmax square is a single composited layer of 4608×4608 CSS px at desktop
  (2701² on a phone). At 2× pixel density that is a very large texture.
- **The wedge:** a wedge-sized element looks the same and stays within the page's own layer size.
- **Main thread:** the animation is compositor-only when nothing else is drawing (0 style recalcs a
  second). When the main thread is drawing anyway, such as during chat streaming, Chrome restyles the beam
  once a frame: about 35 ms a second at 4× CPU throttling, or about 9 ms a second unthrottled.

**T6, lamp as voice: pass after one fix.**
- **States:** listening, thinking and speaking all read at a glance (`shots/voice/sheet.png`).
- **The fix:** the live transcript grew upward from the horizon and ran into the tagline once an answer
  passed two lines. It is now a rolling caption (Step 3).

**T7, existing suite:** baseline 13/13 green, and 13/13 again with the T4 spike applied.

**T8, photo slot: pass after two fixes.**
- **No photo:** the byline kept the empty photo column's gap, so the text was indented 18px (14px on a
  phone). The fix collapses it to one column.
- **Photo on a phone:** the contact links ran 19px past the margin. The fix lets them wrap.
- **Result:** checked with a stand-in photo (layout only), all three states (none, placeholder, set) stay
  inside the margins at 1440 and 390.

**T9, screen sizes: the sketch failed; a flowing first screen passes.**
- **The sketch:** it pinned each piece to a share of the screen height. It held only at 1440×900,
  1920×1080 and 414×896. It broke at:
  - 1366×768 and 1280×720: the tagline ran into TJ's greeting (1366×768 is the most common laptop size)
  - 1024 and 768 wide: the summary ran into the greeting
  - 390, 375 and 360 wide: the questions ran into the byline
- **The fix:** rebuilt as flowing rows (Step 3). There are now no overlaps at all 10 sizes, and Talk to TJ
  is above the fold everywhere.
- **Byline:** above the fold everywhere except two small phones, 375×667 (iPhone SE) and 360×740, where it
  comes straight after the Talk button. Accepted: TJ and the action win, and the name is in the top bar.

**Tests to adapt in Implement:**
- `t4-shared.test.mjs` joins `cv-ui/tests/` once the real first screen replaces the bare shell.
- T2's contrast sweep and T9's viewport check become `test:ui` checks against the built page.
- T8's two states become a `test:ui` check.

## 6. Suggested commit order

Branch: `phase-9-automated-light`, cut from `ui-overhaul` before the first commit.

1. `docs(plans): add phase 9 redesign plan (the automated light)`
2. `feat(theme): night/day/lamp palette, Bricolage + Hanken, system-default theme; pin /ops to its fonts`
3. `refactor(theme): retire gradient tokens, orbs, dot grid, GridSnakes and the unused colour-profile CSS`
4. `refactor(chat): lift conversation state into ChatProvider; FloatingChat becomes the docked shell; closing the panel no longer aborts`
5. `feat(home): the first screen: night sea, TJ on the horizon, inline conversation, lamp as voice orb`
6. `feat(home): daylight sections with ask-TJ lines; headshot slot gated on PROFILE.photo, old photo removed`
7. `feat(articles): case studies and chat panel in the world`
8. `feat(print): daylight print`
9. `docs(design): DESIGN.md from the built world`

## 7. Implementation notes (2026-12-02)

### 7.1 Commits as landed

Steps 2–8 landed as planned (`54a7733` … `9c18f5f`). The finish added five more:
- `ace0281`: detector fixes, measured section-size estimates
- `c43a5ae`: the `/ops` font exception, recorded in the root detector config too
- `275385e`: the first finish-review fix batch (§7.4)
- `e6a7936`: the second fix batch (§7.4)
- the `docs(design)` commit: `DESIGN.md`, its sidecar, and these notes

Every commit passed typecheck, lint (no new findings, compared per file against the committed version), `test:ui`, and the `/ops` pixel diff (0 px after each theme-touching commit).

### 7.2 Found while building

- **The voice orb (regression from Step 3, fixed in Step 7).** `VoiceOrb` read `--gradient-from` and `--gradient-to`, so retiring them left it on the fork's cyan and purple fallbacks. It now draws in the lamp's amber.
- **The Ask button's name.** It was labelled "Ask TJ", which collided with the docked pill's selector and duplicated its name. It is now named by its visible text, "Ask", which on phones is visually hidden but still read out.
- **The docked pill.** It hides at every width while the first screen's chat is on screen, not just on phones, and takes over once that scrolls away. On pages with no first-screen chat (the case studies) it is always shown.
- **Hidden lint finding.** Moving the handoff effect, and its `eslint-disable`, into the provider exposed a pre-existing `setState`-in-effect in the launcher. React's linter skips components that carry a hooks-rule disable. Fixed with a frame callback.
- **Real copy is longer than the sketch's.**
  - The byline uses `PROFILE.title`, `EXPERIENCE[0].company` and the availability sentence verbatim, where the sketch had shortened them.
  - The phone gaps were tightened so the contact links stay above the fold at 390×844. The size test now asserts the links row explicitly.
- **Wide screens.** At 1536px and up, the section-index sidebar collided with the headings. Content now pads to `max(1rem, 50vw − 46rem) + 13.5rem`, the sidebar's own formula, which leaves 110px clearance at every width.
- **Case-study sidebar.** It is daylight text, so it now waits, `inert` and transparent, until the night band has scrolled away.
- **Chat panel stacking.** On phones the case studies' contents button sat above the full-screen chat panel. The panel is now z-70.
- **The contrast sweep's own artifacts.** Fixed one by one, so 0 failures means 0:
  - `content-visibility` left far-off sections unpainted
  - `transition-all` caught text mid-fade
  - SVG text is painted by `fill`, not `color`
  - fixed chrome landed at arbitrary spots in full-page captures
  - the case-study sidebar sits at opacity 0
- **Print.** Paper is daylight whatever the screen's scheme: the tokens are forced in `@media print`. The summary stays on paper even though A4 width triggers the phone layout. Headings keep with their first lines, without forcing whole roles onto new pages.

### 7.3 Tests

`test:ui`: 24 tests, up from 13. New ones cover:
- closing the panel mid-reply
- the phone first screen answering in place
- the shared conversation in both directions, mid-reply, after a reload, and in voice
- 10 viewports (overlaps, Talk to TJ and the contact links above the fold, no sideways scroll)
- first-screen AA contrast at 12 beam angles in both schemes
- the photo slot in both states
- the "Ask TJ" handoff from the daylight sections and from a case-study band

`test:articles`: 17/17 (content untouched).

Contrast, from the scratch sweep `process/scratch/phase-9/t2-real.mjs`:
- **Homepage:** 452 text runs, 0 below AA, in both schemes, with the beam at every angle.
- **Case studies:** 556 and 488 runs, 0 below AA. The only flags are phone body text scrolled under the fixed docked pill.

### 7.4 Finish review

The shipped finish reviewer ran against the direction contract, with the chosen sketch as the critique reference (code-led, so there was no comp). Its first verdict was **fix**, and every item went into `275385e`:

| # | Finding | Outcome |
|---|---|---|
| — | FORM's seed reference was spelled with a space | Respelled; the checker now passes |
| 1 | Hard seam where the night ends and the daylight starts | A dusk band (sea → dusk → dawn → fog paper) |
| 2 | The phone dropped the summary entirely | It now opens the daylight section on phones |
| 3 | Phone contact row below the fold | My capture tool used a 900px-tall viewport. At 390×844 it was already in, and is now asserted |
| 4 | The beam was cut by an edge under the nav | The light reaches up under the nav; the horizon is still the cut |
| 5 | TJ's persona and "text or voice" drifted in the panel and on the phone pill | One greeting; the subtitle and the phone pill both say text or voice |
| 6 | Homepage source badges read "Taher Jamali" | Now "Taher's CV · Experience" and similar |
| 7 | No case studies in the first-screen nav | A "Case studies" disclosure lists both |
| 8 | "Live — open the chat to try it" was an instruction with no control | Cut: the band's amber line is the control |

Also acted on:
- The panel's avatar is now the lamp.
- The voice states were captured in the build.

**Verdict pass 1:** the seed and fixes 1, 2 and 4–8 resolved; fix 3 partial (no 390×844 capture). It also found one regression: "text or voice" made the phone pill 204px wide, and it covered headings and text as you scrolled.

**Second batch (`e6a7936`):**
- **Fix 3.** A real 390×844 capture, plus tighter phone gaps. The contact links end at y=828, and the test asserts them.
- **The pill.** On phones its "text or voice" tail folds away 3.5s after it appears: 204px, then 113px. The words stay in its accessible name.
- **The degraded-answer banner.** The documenter found it used Tailwind amber, which breaks the Lamp Rule. It is now a neutral fog tint.

**Verdict pass 2: ship.** Fix 3 and the regression are resolved. That verdict covers what the captures show; no capture shows the banner change.

**DESIGN.md.** The shipped documenter wrote `cv-ui/DESIGN.md` and `cv-ui/.impeccable/design.json` from the built code, then refreshed both for the pill fold. Space Grotesk and DM Sans are recorded as detector exceptions scoped to `index.css` (for `/ops` only), in both detector configs.

Left as ceiling notes, not fixes:
- contours on the case studies
- a scroll-driven dusk
- a glitter path for the lamp on the sea

### 7.5 New UI copy for Taher's review

None of this makes a claim about Taher; it's questions and labels.
- **First screen:**
  - greeting: "I'm TJ, Taher's AI. Ask me anything about his work. Type it, or just say it out loud."
  - placeholder: "What did Taher build at Apple?"
  - "You asked", "TJ is thinking…", "See the whole conversation"
- **Chat panel:**
  - greeting: "Hi! I'm TJ, Taher's AI. Ask me anything about his work. Type it, or tap the mic and say it out loud."
  - subtitle: "Taher's AI · text or voice"
- **Docked pill:** "Ask TJ · text or voice".
- **"Ask TJ" lines:**
  - Ask TJ how the pentesting agent decides which model to trust
  - Ask TJ about his data science work
  - Ask TJ how this site was built
  - Ask TJ what he changed in the fork
  - Ask TJ about the RAG agent
- **Headings and source badges:**
  - "Selected projects" and "Skills & stack" (sentence case)
  - "Taher's CV · <section>" on homepage source badges

### 7.6 Known gaps and follow-ups

- **Phone byline on small phones.** At 375×667 and 360×740 the role and contact line sits just below the first screen (accepted in T9).
- **The beam.** It is subtler than in the chosen sketch, because it is held to AA contrast (T2).
- **Bold figures.** The emphasis bolds the number only, so "**24**-case" reads slightly split.
- **Old sessions.** A visitor's stored conversation from before this change keeps the old greeting. It isn't filtered from the API history until a new session starts.
- **Unused fork blocks.** `content-types.tsx` still has blocks neither case study uses (InfoCard, Manifesto, the download buttons and others). They are restyled only by the token change.
- **Voice on the first screen shows only the caption while it runs.** The spoken exchange joins the text conversation (and the sea below the field) when the visitor ends voice, as designed in phase 5b. Showing it below the field as it happens is a possible follow-up; not decided.

### 7.7 Manual test (2026-12-03)

Taher ran the manual test on the built site. One bug, fixed in `f9d8393`:

- **The voice caption vanished mid-answer.** TJ's words appeared under the lamp, then disappeared while he
  was still talking.
  - **Cause:** `useVoiceMode` cleared the caption on `generationComplete`. Gemini Live finishes generating
    a reply well before it finishes playing it, so the caption went blank partway through the audio. It
    dates from phase 5b and affected the panel's `VoiceOrb` too; the first screen just made it obvious.
  - **Fix:** the caption keeps its own copy of the reply and keeps revealing it in step with the audio. It
    clears once playback ends. A new reply restarts it only after `turnComplete`, so a transcript fragment
    that trails its own generation can't restart it. Barge-in still clears it at once.
  - **Test:** a new `test:ui` check drives a scripted Gemini Live session through Playwright's WebSocket
    routing and a fake microphone. The 4 seconds of audio arrive at once and generation completes at once,
    the worst case. It fails on the old hook ("caption cleared while TJ was still speaking") and passes on
    the fix.

`test:ui`: 25/25 (was 24). Typecheck clean; lint has no new findings (the hook's two
`exhaustive-deps` warnings predate this phase).
