---
name: Taher Jamali, digital CV
description: The Automated Light. A night sea with a lamp on the horizon that answers by text or voice, giving way to daylight sea-fog paper where the CV reads as open text.
colors:
  sky-top: "#0e1d33"
  sky-mid: "#1a3352"
  sky-low: "#3d5f7a"
  horizon: "#9fb8c6"
  sea-shallow: "#1b3248"
  sea: "#0c1a2b"
  moon: "#eef1ec"
  night-text: "#d2dce4"
  fog: "#b8c7d3"
  fog-dim: "#9fb2c1"
  lamp: "#ffb547"
  lamp-hover: "#ffc46b"
  lamp-soft: "#ffd99a"
  lamp-caption: "#ffe3b3"
  lamp-ink: "#2a1600"
  lamp-text-day: "#985300"
  day-background: "hsl(195 24% 93%)"
  day-card: "hsl(195 25% 97%)"
  day-muted: "hsl(198 24% 89%)"
  day-ink: "hsl(210 56% 14%)"
  day-ink-muted: "hsl(208 21% 37%)"
  day-primary: "hsl(208 63% 31%)"
  day-border: "hsl(201 20% 81%)"
  day-contour: "#b7c8d1"
  dark-background: "hsl(211 52% 12%)"
  dark-card: "hsl(212 49% 15%)"
  dark-ink: "hsl(202 28% 92%)"
  dark-ink-muted: "hsl(207 21% 68%)"
  dark-primary: "hsl(206 66% 74%)"
  dark-border: "hsl(210 31% 24%)"
  dark-contour: "#22384d"
typography:
  display:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.4rem, min(5.6vw, 8vh), 5.1rem)"
    fontWeight: 750
    lineHeight: 0.98
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.2rem, 4vw, 3.6rem)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 2.3vw, 2.05rem)"
    fontWeight: 650
    lineHeight: 1.12
    letterSpacing: "-0.02em"
  tj-voice:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.45rem, 2.35vw, 2.15rem)"
    fontWeight: 500
    lineHeight: 1.18
    letterSpacing: "-0.015em"
  lead:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "19.5px"
    fontWeight: 400
    lineHeight: 1.55
  body:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17.5px"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.5
  button:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1
rounded:
  sm: "8px"
  md: "14px"
  lg: "16px"
  pill: "999px"
spacing:
  gutter: "clamp(20px, 8.3vw, 120px)"
  section: "clamp(72px, 10vw, 120px)"
  heading-gap: "clamp(40px, 5vw, 72px)"
  row: "clamp(56px, 7vw, 96px)"
  column-gap: "clamp(24px, 5vw, 80px)"
  block: "22px"
components:
  button-talk:
    backgroundColor: "{colors.lamp}"
    textColor: "{colors.lamp-ink}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: "0 22px"
    height: "50px"
  button-talk-hover:
    backgroundColor: "{colors.lamp-hover}"
  button-ghost-night:
    textColor: "{colors.moon}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: "0 22px"
    height: "50px"
  ask-field:
    backgroundColor: "rgba(8, 18, 31, 0.55)"
    textColor: "{colors.moon}"
    rounded: "{rounded.pill}"
    padding: "7px 7px 7px 22px"
  docked-pill:
    backgroundColor: "{colors.sky-top}"
    textColor: "{colors.moon}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: "0 20px 0 18px"
    height: "56px"
  docked-pill-hover:
    backgroundColor: "{colors.sky-mid}"
  source-chip:
    textColor: "{colors.moon}"
    rounded: "{rounded.pill}"
    padding: "5px 12px"
  chat-panel:
    backgroundColor: "{colors.sea}"
    textColor: "{colors.moon}"
    rounded: "{rounded.lg}"
    width: "360px"
    height: "500px"
  chat-panel-header:
    backgroundColor: "{colors.sky-top}"
    textColor: "{colors.moon}"
    padding: "16px"
  bubble-tj:
    backgroundColor: "rgba(255, 255, 255, 0.06)"
    textColor: "{colors.moon}"
    rounded: "{rounded.lg}"
    padding: "10px 16px"
  bubble-visitor:
    backgroundColor: "#1d3550"
    textColor: "{colors.moon}"
    rounded: "{rounded.lg}"
    padding: "10px 16px"
  callout:
    backgroundColor: "{colors.day-muted}"
    textColor: "{colors.day-ink}"
    rounded: "{rounded.md}"
    padding: "18px 22px"
---

# Design System: Taher Jamali, digital CV

## Overview

**Creative North Star: "The Automated Light"**

An automated lighthouse replaced its keeper with a light that keeps watch by itself. That is the site's thesis ("systems that watch themselves") made into a place, and TJ, the chatbot that answers about Taher's work by text or voice, is the light. Every page opens at night: a deep marine sky over a bright horizon line, with TJ's lamp sitting on that line and speaking in first person. Scrolling down, the night gives way through dusk into daylight sea-fog paper with deep blue ink, where the CV reads as open text on one quiet grid. Every page closes at night again, with the lamp's amber button back in reach.

The density is generous and calm: large display type, a 66ch reading measure, wide gaps between roles. Atmosphere comes from three materials only: the sky gradient, the horizon line with its soft glow, and lamp light (the lamp itself, its glow, one slow beam). The one drawn motif is a set of faint depth contours. Everything else is type on a field.

This world was chosen against a ruled, boxed "report" CV (tables, bordered cells, condensed caps labels everywhere) and against the cyan-to-purple AI-portfolio look. Both are confirmed rejections.

**Key Characteristics:**
- Night first, daylight below, night at the close: one continuous sheet, not stacked boxes.
- Lamp amber is TJ's colour and appears nowhere else.
- Bricolage Grotesque display set tight and heavy; Hanken Grotesk text set open.
- Pills and soft, low shadows for controls; open text for content.
- One slow beam sweep as the signature motion, frozen under reduced motion.

## Colors

A rationed palette: a family of night blues, a fog paper with blue ink, and a single warm lamp amber that is reserved for one meaning.

### Primary
- **Lamp Amber** (lamp): TJ, and only TJ. The lamp on the horizon, the Talk to TJ button, the dot before every "Ask TJ" line, the docked pill's dot, the voice orb, the caret in TJ's fields. Hover lifts to **Lamp Hover** (lamp-hover).
- **Lamp Light** (lamp-soft): TJ's greeting on the horizon, links inside TJ's answers, text selection everywhere, and suggested questions on hover. **Lamp Caption** (lamp-caption) is the rolling voice caption, one step lighter for contrast against the beam.
- **Lamp Ink** (lamp-ink): text on a lamp-amber fill.
- **Daylight Lamp Text** (lamp-text-day): lamp amber darkened to AA for "Ask TJ" lines on fog paper. In the dark scheme the token resolves to Lamp Amber itself.

### Secondary
- **Harbour Blue** (day-primary): links, controls and the focus ring in daylight. In the dark scheme it lifts to **Night Harbour** (dark-primary). Never amber.

### Neutral
- **Night Sky** (sky-top → sky-mid → sky-low): the first screen's sky, the case-study band, the docked pill and the chat panel's header and footer. The sky gradient runs top to bottom through these three stops.
- **Horizon** (horizon): the bright line where sky meets sea, a 3px edge with a soft glow, fading into **Shallow Sea** (sea-shallow) beneath it.
- **Deep Sea** (sea): the sea under the horizon, the chat panel body, and the start of every night close.
- **Moonlight** (moon): primary text and focus outline on any night surface.
- **Night Text** (night-text): secondary text on night surfaces at reading length (the summary, the case-study subtitle, the close's paragraph).
- **Sea Fog** (fog) and **Dim Fog** (fog-dim): tertiary text, nav links and links on night surfaces; Dim Fog is placeholders only.
- **Fog Paper** (day-background) with **Pale Fog** (day-card) and **Fog Tint** (day-muted): the daylight page, raised chrome and the one tinted block (callouts).
- **Deep Blue Ink** (day-ink) and **Slate Ink** (day-ink-muted): daylight text, the first for headings and leads, the second for body paragraphs and side columns.
- **Fog Line** (day-border) and **Depth Contour** (day-contour): hairlines, and the contour motif.
- **Dark scheme** (dark-*): below the first screen the sea simply stays at night: background, card, ink, border and contour all have night counterparts, and the dusk transition collapses into continuous sea.

### Named Rules
**The Lamp Rule.** Lamp amber means TJ and nothing else, anywhere on the site. Every amber thing is a way to ask TJ or is TJ speaking; links, status, warnings, charts and code are never amber.

**The Night Holds TJ Rule.** TJ lives at night in both schemes. The first screen, the chat panel, the docked pill and every page's close are night surfaces whatever the colour scheme; only the content between them follows light or dark.

**The Daylight Paper Rule.** Printed, the CV is always daylight: white paper, deep blue ink, the night and the lamp removed, whatever the screen's scheme.

## Typography

**Display Font:** Bricolage Grotesque (with ui-sans-serif, system-ui), variable 200 to 800, self-hosted
**Body Font:** Hanken Grotesk (with ui-sans-serif, system-ui), variable 100 to 900 with italics, self-hosted

**Character:** Bricolage is warm and slightly idiosyncratic, set heavy with tight negative tracking so the tagline reads like a sign in the sky; Hanken is a plain, open grotesk that lets long paragraphs breathe at a 1.6 to 1.65 line height.

### Hierarchy
- **Display** (750, clamp 2.4 to 5.1rem, 0.98): the tagline in the sky, max 13.5ch, balanced. Case-study titles use the same voice at clamp 2.2 to 3.6rem.
- **Headline** (700, clamp 2.2 to 3.6rem, 1): section headings, in daylight and in the night close. Compact sections step down to clamp 1.8 to 2.6rem.
- **Title** (650, clamp 1.5 to 2.05rem, 1.12): a role or a project, balanced. Smaller display titles (1.1 to 1.15rem, 650) head case-study points and steps.
- **TJ's Voice** (500, clamp 1.45 to 2.15rem, 1.18): TJ's greeting on the horizon and the rolling voice caption, always in lamp light. Bold words inside it go one step brighter (`#fff1d6`).
- **Lead** (400, 19.5px, 1.55): the first paragraph of a role, in Deep Blue Ink.
- **Body** (400, 17.5px, 1.65): paragraphs in Slate Ink, max 66ch; figures in them are set semibold in the ink colour.
- **Label** (600, 15px): the side column (dates, locations, stacks), meta lines and status lines. Sentence case, never tracked caps.

### Named Rules
**The Sentence Case Rule.** No uppercase labels and no tracked caps anywhere in the world; hierarchy comes from size, weight and ink.

**The Tabular Figures Rule.** Dates, metrics and tables use tabular numerals, set semibold in the ink colour, so the numbers are the first thing a scanning eye lands on.

## Layout

One gutter rules every page: clamp(20px, 8.3vw, 120px) on each side. At 1536px and above a section-index sidebar appears at the left and the gutter widens to clear it, so the first screen and the sections below stay aligned on the same left edge.

**The first screen** is three rows filling at least the small viewport height: nav, sky, sea. The sky takes the spare height, and its bottom edge is the horizon, so nothing is pinned to a share of the viewport and nothing collides at any size. In the sky, the tagline sits upper left and the summary sits in a right column of min(30rem, 34vw); TJ's lamp and greeting sit on the horizon at the left margin. On the sea: the ask field (max 50rem), suggested questions, then a byline of role, employer, location, availability and links. Below 720px the summary leaves the first screen, the nav links collapse, and Talk to TJ becomes a full-width button under the field.

**Daylight sections** are open text on a two-column grid: a narrow side column (150 to 220px) for dates, places and stacks, and a text column at minmax(0, 44rem) with paragraphs capped at 66ch. Roles are separated by space alone (clamp 56 to 96px), never by rules or boxes. On a phone the grid becomes one column and the side column turns into an inline line above the text (below it, for projects).

**Case studies** keep a 48rem article column. A full-bleed night band carries the title, meta and TJ's lamp; the article reads in daylight; a full-bleed night close ends the page.

**Transitions between worlds** are gradients, not edges: the first daylight section starts at the sea colour and passes through two dusk stops into fog paper over 340px; each close runs from sea up to the mid sky.

## Elevation & Depth

Depth is atmospheric first: gradients of sky and sea, the horizon's glow, and lamp light (glow, beam, reflection on the sea) do the work that cards and shadows do elsewhere. Shadows exist only on things that float or are pressed: controls on the sea, the docked pill, the chat panel, the case-study menu. They are soft, long and low, never hard or offset.

### Shadow Vocabulary
- **Float** (`box-shadow: 0 18px 40px -18px rgba(0,0,0,0.6)`): the ask field and the cases menu, floating on night.
- **Docked** (`box-shadow: 0 14px 36px -12px rgba(14,29,51,0.55)`): the docked Ask TJ pill.
- **Lamp Lift** (`box-shadow: 0 8px 24px -8px rgba(255,181,71,0.7)`): an amber glow under every lamp-filled button.
- **Lamp Glow** (`box-shadow: 0 0 0 6px rgba(255,181,71,0.18), 0 0 28px 8px rgba(255,181,71,0.45)`): the lamp itself; smaller lamps scale the same two layers down.
- **Horizon Glow** (`box-shadow: 0 0 18px 2px rgba(159,184,198,0.35)`): under the 3px horizon line.
- **Hairline Ring** (`box-shadow: inset 0 0 0 1px rgba(184,199,211,0.28 to 0.35)`): ghost controls and chips on night, in place of a border; it brightens to Moonlight on hover or focus.

### Named Rules
**The Atmosphere-Not-Boxes Rule.** Content never sits in a raised card. Depth belongs to the sky, the sea and the lamp; shadows are for floating controls only.

**The Lit-Sky Rule.** The beam lights the sky only. It is clipped at the horizon so the sea, where every control sits, stays dark, and its strength is capped where every text run keeps AA.

## Shapes

Two form languages. Controls are pills: fields, buttons, chips, the docked launcher, icon buttons (round). Containers that must exist (the chat panel, the cases menu, the callout tint, chat bubbles) use soft rounded rectangles of 14 to 16px; a chat bubble flattens its tail corner to 6px on the speaker's side. The lamp, the "Ask TJ" dots and the portrait slot are circles. The only straight lines are the horizon and the short 14px dash before each suggested question; the only drawn curves are the depth contours, 1px strokes fading from 100% to 30% opacity.

## Components

### Buttons
- **Shape:** full pill (999px), 50px tall on night (44px secondary on phones).
- **Talk to TJ (primary):** Lamp Amber fill with Lamp Ink text, 16px semibold, Lamp Lift shadow; hover to Lamp Hover. It is the primary action on the first screen and in every close ("Ask TJ · text or voice").
- **Ask (ghost):** transparent with Moonlight text and a Hairline Ring; hover brightens the ring to Moonlight. On a phone it is icon only and keeps its accessible name.
- **End voice:** transparent with a 1.5px lamp-amber ring; hover adds a 12% amber tint.
- **Text links in daylight:** Harbour Blue, semibold, with an arrow that nudges 2px right on hover.

### Ask TJ lines
- **Style:** a 10px lamp dot with a 4px amber halo, then a semibold sentence in Daylight Lamp Text. One closes each role and project; it opens TJ with that question.

### Chips
- **Source chips:** pills with Moonlight text and a Hairline Ring (5px 12px, 14px), naming where TJ's answer came from; hover brightens the ring.
- **Suggested questions:** not chips. Plain Sea Fog text led by a 14px dash; hover turns them Lamp Light.

### Cards / Containers
- **Corner Style:** 14px for the callout and menu, 16px for the chat panel.
- **Background:** the callout is a Fog Tint block with no border; the chat panel is Deep Sea with a Night Sky header and footer.
- **Shadow Strategy:** none on content; Float or the panel's large shadow on overlays only.
- **Border:** the chat panel uses a 10% white hairline and hairline dividers between header, log and footer.
- **Internal Padding:** 18px 22px for callouts; 16px for panel regions.

### Inputs / Fields
- **Style:** a pill on night: rgba(8,18,31,0.55) fill, Hairline Ring, 18px medium Moonlight text, Dim Fog placeholder, lamp-amber caret. The field holds the Ask button inside its right end on desktop.
- **Focus:** the ring thickens to 1.5px Moonlight; no glow.
- **Disabled:** 60% opacity.

### Navigation
- **First screen:** the name as a Bricolage 700 wordmark at left; section links in Sea Fog at 15px on the right, brightening to Moonlight on hover; case studies open from a small night menu (14px corners, Float shadow). Hidden below 720px.
- **Section index:** a scroll-spy sidebar at 1536px and wider; below that, a top-left pill showing the current section with a dropdown.
- **Case-study breadcrumb:** a fixed pill (Home › page title) at top left; the theme toggle is a round 40px button at top right.

### The Lamp (signature component)
TJ's presence. An 18px circle (14px on phones and in bands) with a warm white core fading into Lamp Amber, wrapped in Lamp Glow, sitting on the horizon with TJ's greeting beside it. One beam (a soft conic wedge, blurred, screen-blended) turns from it once every 16 seconds; it pauses off screen and freezes at a fixed angle under reduced motion. When voice is on, the lamp is TJ's voice orb: a ring closes in with the visitor's mic level while listening, the lamp swells with TJ's output level while speaking, the glow breathes while thinking, and the greeting becomes a two-line rolling caption in Lamp Caption.

### Docked Ask TJ pill and chat panel
Past the first screen, a 56px Night Sky pill takes the bottom-right corner: lamp dot, "Ask TJ", then "text or voice" in Sea Fog. On phones (639px and narrower) that tail folds away 3.5 seconds after the pill appears (a 0.5s ease-in collapse of width and opacity, a single step under reduced motion), leaving "Ask TJ" so the pill stops covering the page; the words stay in its accessible name. Desktop keeps the full pill. It opens a 360 by 500px night panel (full screen on phones) whose header shows the lamp, "TJ" and "Taher's AI · text or voice", with a round mic button. TJ's bubbles are a 6% white wash; the visitor's are a deeper blue (#1d3550). TJ's links read in Lamp Light and the streaming cursor blinks in Lamp Amber.

## Do's and Don'ts

### Do:
- **Do** reserve lamp amber (#ffb547 and its lamp-soft, lamp-caption, lamp-text-day variants) for TJ: the lamp, TJ's words, and every way to ask TJ.
- **Do** keep TJ's surfaces at night in both colour schemes: the first screen, the chat panel, the docked pill and every page's close.
- **Do** move between night and daylight with a gradient through the dusk stops, never a hard edge.
- **Do** set content as open text on the side-column and 44rem text-column grid, separated by space.
- **Do** use pills with a Hairline Ring for controls on night, and Lamp Lift only under lamp-filled buttons.
- **Do** freeze the beam and stop the lamp's swelling and breathing under reduced motion.
- **Do** check every text run over the sky and beam against AA at the beam's brightest pass; lift the text, never the beam.

### Don't:
- **Don't** use amber, gold or orange for links, status, warnings or decoration; Harbour Blue carries links and controls.
- **Don't** put content in bordered cells, ruled tables or raised cards; the callout's flat tint is the only content block.
- **Don't** use uppercase or tracked-caps labels, or a label line above a heading.
- **Don't** let the beam or the lamp's glow light the sea or sit behind text at a strength that drops it below AA.
- **Don't** bring back the cyan-to-purple gradients, orbs, dot grids or glowing headshot ring of the fork's AI-portfolio look.
- **Don't** set the portrait beside TJ's lamp; the photo belongs beside the byline and in the close.
- **Don't** apply this world to `/ops`: it keeps Space Grotesk and DM Sans and its own forced-dark tokens (`src/ops/ops-theme.ts`) as a deliberate exception.
