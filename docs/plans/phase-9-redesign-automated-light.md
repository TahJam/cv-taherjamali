# Phase 9 — Redesign: the Automated Light

**Status:** Approved (2026-12-02). Taher accepted D1–D6 as recommended and added D7, the headshot slot.
Next: the Test stage.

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
- **Provider:** `ChatProvider` owns messages, streaming, session, voice and the `tj:open-chat` handoff.
- **Panel:** `FloatingChat` becomes a thin docked shell over it. Its behaviour is unchanged, and the
  existing `test:ui` chat tests must pass untouched.

### Step 3 — The first screen
- **Sky:** the night sky with one beam, frozen under reduced motion.
- **Horizon:** TJ's lamp and greeting.
- **Sea:** the inline conversation (field, Ask, Talk to TJ, three questions, then streamed answers with
  RAG source badges).
- **Byline:** role, availability and contact.
- **Lamp as voice orb (D2).**
- **Docked pill:** appears past the first screen.

### Step 4 — The homepage below the fold
- **Light:** the sky gives way to daylight.
- **Content:** Experience, Projects, Education, Skills and Contact as open text, with an amber "Ask TJ"
  line where a question is natural.
- **Section index:** `HomeToc` restyled.
- **Removals:** D6.
- **Photo slot:** D7, in the byline and the Contact close, gated on `PROFILE.photo`.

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
| T8 | The photo slot renders nothing while `PROFILE.photo` is null, and fits the byline at 390 and 1440 when set | the sketch's placeholder ring (`lighthouse.html`), plus a `test:ui` check for both states |
| T7 | The existing `test:ui` suite keeps passing | selectors moved only where an element's purpose is unchanged |

## 6. Suggested commit order

Branch: `phase-9-automated-light`, cut from `ui-overhaul` before the first commit.

1. `docs(plans): add phase 9 redesign plan (the automated light)`
2. `feat(theme): night/day/lamp palette, Bricolage + Hanken, system-default theme; pin /ops to its fonts`
3. `refactor(theme): retire gradient tokens, orbs, dot grid, GridSnakes and the unused colour-profile CSS`
4. `refactor(chat): lift conversation state into ChatProvider; FloatingChat becomes the docked shell`
5. `feat(home): the first screen: night sea, TJ on the horizon, inline conversation, lamp as voice orb`
6. `feat(home): daylight sections with ask-TJ lines; headshot slot gated on PROFILE.photo, old photo removed`
7. `feat(articles): case studies and chat panel in the world`
8. `feat(print): daylight print`
9. `docs(design): DESIGN.md from the built world`
