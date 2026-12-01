# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Both readers matter equally, so the first screen serves the quick scan and the depth is one click away
(confirmed 2026-12-01).

- **Hiring managers and engineers.** A technical reader, usually arriving from an application or LinkedIn,
  judging depth: how Taher thinks, what he has actually built, whether it holds up. They have a few minutes
  and will open a case study or question the chatbot.
- **Recruiters screening.** A non-specialist with about 30 seconds, matching him to a role on title,
  employer, availability and a résumé. They rarely go deeper than the first screen.

## Product Purpose

The site is Taher Jamali's digital CV: a CV that shows the work instead of listing it. Success means the
right reader contacts him for a senior role. That means a recruiter can place him in seconds and an
engineer leaves convinced by evidence, not adjectives.

**Target:** senior roles in **AI / agent engineering**. This is the lean the site's emphasis follows
(confirmed 2026-12-01). The broader availability line still names software engineering, ML and
AI/agent-focused roles.

## Positioning

Most AI-engineer portfolios claim AI skills. This one *is* a production AI system, and a reader can check
that.
- TJ, the chatbot that answers questions about Taher's work by text or voice, runs on agentic RAG over his
  real content.
- It is measured by a 67-case eval suite and defended against prompt injection.
- It is observed through an LLMOps dashboard.
- Two case studies document how it was built.

The tagline names the same thread as his day job and his flagship project: **"I turn manual pentesting into
systems that watch themselves."** He builds autonomous systems that check their own work: an autonomous
multi-agent pentesting system, a scanning pipeline that re-verifies its own findings, and the self-evaluating
chatbot on this site.

## Operating Context

- Readers arrive cold from a job application, a LinkedIn profile, or a link a recruiter forwards. Many land
  on a phone first.
- The homepage is the CV. The case studies (`/building-this-site`, `/career-ops-fork`) are the depth.
- TJ is the interactive path: a reader can ask instead of scanning.
- `/ops` is a password-protected operations dashboard, unlinked from the public site.
- Recruiters forward résumés as PDFs, so a downloadable résumé is part of the job (pending; see Evidence).

## Capabilities and Constraints

- **Pages:**
  - homepage (hero → Experience → Projects → Education → Skills → Contact)
  - two case-study pages
  - `/ops`
  - 404
- **Chat:** TJ is a floating widget on every public page, with text and voice (Gemini Live).
- **English only.** The bilingual layer was removed deliberately; do not reintroduce it.
- **Content sensitivity:**
  - Allowed by name: Apple, SAP BTP and Cloud Foundry.
  - Never shown: internal tool names, ticket numbers and PR numbers. Describe those by pattern and impact
    instead.
  - This applies to site copy and chatbot/RAG content alike.
- **Content source of truth:**
  - `src/cv-data.ts` for the homepage
  - `src/articles/*-content.ts` for the case studies
  - `public/llms.txt` for RAG
  - Factual copy changes go to Taher before they ship.
- **Two services:** the site and the chat service deploy separately (see `docs/adr/002-chat-service-isolation.md`).
  The UI never imports from the chat service.
- **No custom domain yet:** the site is on `taherjamali.vercel.app`.

## Brand Commitments

- **Tagline (locked):** "I turn manual pentesting into systems that watch themselves."
- **Chatbot persona name (binding):** TJ, Taher's AI. It speaks in first person as Taher.
- **Everything else is open for the redesign (confirmed 2026-12-01):** palette, typography, dark-mode
  default and the hero photo treatment. The current cyan→purple "AI portfolio" look inherited from the
  santifer.io fork is an anti-reference, not a commitment.

## Evidence on Hand

- **Experience:**
  - Software Engineer, Siri Info Solutions, client Apple (SAP BTP team), 2024–present, Austin, TX.
  - Data Scientist, Chirality Research Inc, 2022–2023, Houston, TX.
  - Quantified bullets are in `src/cv-data.ts`: 95% single-pass accuracy on a 24-case benchmark, 68× redundant
    work eliminated, a scanning platform covering 100+ applications.
- **Education:** BS Computer Science, UC Davis.
- **Case studies:**
  - `src/articles/digital-cv-content.ts` (this site)
  - `src/articles/career-ops-content.ts` (career-ops fork, public at github.com/TahJam/career-ops-tj)
- **Live system evidence:**
  - TJ itself
  - the eval suite (latest run 62/67, 93%, 2026-12-01)
  - `/ops`
- **Assets:**
  - headshot: `public/headshot.webp` and `headshot.png`
  - career-ops logo
- **Source document:** `project_portfolio.md` at the repo root. It is employer-sensitive; see Capabilities and
  Constraints.
- **Absent — do not fabricate:**
  - a résumé PDF (pending from Taher; `PROFILE.resumeUrl` gates the link)
  - testimonials or references
  - press
  - client logos
  - a custom domain

## Product Principles

1. **Show, don't claim.** Every capability statement points to something the reader can open, ask or
   verify: a case study, TJ, or a number with its source.
2. **Two speeds, one page.** The 30-second scan (who, what, where, how to reach him) never waits on the
   depth. The depth never hides behind the scan.
3. **The thesis is the throughline.** "Systems that watch themselves" connects his job, his flagship and
   this site. Emphasis goes to work that shows it.
4. **AI engineering first, security as the proving ground.** Lead with building AI/agent systems that hold
   up in production. Security is the domain where they were tested.
5. **Accurate over impressive.** Numbers stay tied to their latest real measurement (for example the eval
   pass rate went from 98% to 93% when the suite grew). Nothing is inflated or invented.

## Accessibility & Inclusion

- **Working standard:** WCAG 2.2 AA. This is inferred from the 2026-12-01 overhaul fixes and has not been
  confirmed separately.
- **Practices in place, guarded by `npm run test:ui`:**
  - keyboard-operable navigation
  - a global skip link
  - reduced motion honoured everywhere
  - a stable (non-animated) h1
  - print-friendly output
