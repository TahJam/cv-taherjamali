---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: ["src/DigitalCvCaseStudy.tsx","src/CareerOpsCaseStudy.tsx","src/FloatingChat.tsx"]
---

# Homepage and case studies (cv-ui/src/App.tsx, articles/*)

**Scope:** the homepage, both case-study pages and the TJ chat panel. `/ops` keeps its own look.
**Mode:** Persuade (the homepage); the case studies are Read inside the same world.

**Audience and job:** recruiters (30-second scan: title, employer, availability, contact) and hiring
engineers (depth: case studies, asking TJ). The action they came for is to place Taher and reach him; the
action this site alone can offer is asking TJ, by text or voice.

**Proof:** TJ itself, answering live; real figures from `cv-data.ts`; the two case studies.

**Constraints:** the tagline is locked; TJ is the binding persona name; no headshot yet, but a slot for one (Taher is finding a photo):
it renders only when `PROFILE.photo` is set, beside the byline and in the Contact close, never beside TJ's lamp; English only; content-sensitivity rule from PRODUCT.md. The rejected phase 8 report look
(ruled tables, bordered cells, condensed caps labels everywhere) is the anti-reference, along with the
fork's cyan-purple AI-portfolio look.

**What Taher wants back from the pre-phase-8 look (2026-12-02):** atmosphere and depth, room to breathe,
some life and motion, and the feeling of a person rather than a form.

**Chosen direction:** The Automated Light (chosen on the decision page, 2026-12-02, from a sketch on real
content).

**Memorable moment:** the lamp on the horizon is TJ. When you talk to it, the lamp is what listens and
speaks, and its beam pulses with TJ's voice.

**Unresolved:** whether TJ's first answer appears in place on the first screen or in the docked panel
(Taher: "let the sketch decide"; recommendation in the plan).

## Direction contract

THESIS: Taher's thesis as a place. The automated lighthouse replaced its keeper with a light that keeps
watch by itself; TJ is that light, always on, answering about his work by text or voice. Refuses the
split hero (copy left, product right) and the boxed-section CV.

OWN-WORLD: a night sea, deep marine blues (#0e1d33 to #3d5f7a) over a bright horizon line, and below the
fold daylight sea-fog paper (#eaf0f2) with deep blue ink (#102438). Lamp amber (#ffb547) means TJ and
nothing else, anywhere. Bricolage Grotesque for display, Hanken Grotesk for text. Pills and soft shadows,
no ruled tables, no bordered cells, no caps labels, no cards as structure. Faint depth contours are the
one drawn motif.

STORY: the visitor reads the claim, meets TJ in first person on the horizon, and learns in one line that
they can type or talk. A recruiter gets title, employer, availability and contact without scrolling. An
engineer asks TJ or scrolls into daylight, where every role and project has its own "Ask TJ" line.

FIRST VIEWPORT: nav (name wordmark left, sections right). The tagline at about 5rem in the sky, upper
left, the summary in the right of the sky. The first screen flows as three rows (nav, sky, sea): the sky
takes the spare height and its bottom edge is the horizon (about two-thirds down at 1440×900), so nothing
collides at any screen size. TJ's lamp sits on the horizon at the left margin, with TJ's greeting in amber
display type above the line; while voice is on, the greeting becomes a two-line rolling caption. On the sea: the ask field with Ask
and a lamp-amber Talk to TJ button (the primary action), and three suggested questions. At the bottom, beside the photo slot when a photo is set:
role, employer, location, availability, email, GitHub, LinkedIn. On a phone, Talk to TJ is a full-width
button under the field and the summary moves below the fold.

FORM: the Automated Light, position 6 of the ordered grounded list, seed: feb692bdd97a9705. Raised by
declined challengers: rationed colour (Bauhaus), one horizon line (city-pop), one continuous sheet from
night to day (crane), one rendered sky field (shader portal). Signature interaction: the lamp is TJ's
voice orb, and the beam pulses with its output level. Motion grammar: one slow beam sweep, frozen under
reduced motion; the sky gives way to daylight as you scroll.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
