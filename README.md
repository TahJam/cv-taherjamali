# Taher Jamali — Digital CV

> Software Engineer — Machine Learning & Platform Security. I turn manual pentesting into systems that watch themselves.

[![License: MIT](https://img.shields.io/badge/license-MIT-informational?style=flat-square)](#license)
[![Built with Claude Code](https://img.shields.io/badge/built%20with-Claude%20Code-blueviolet?style=flat-square)](https://claude.ai/code)

This is a fork of [santifer.io](https://github.com/santifer/cv-santiago) (Santiago Fernández's AI-powered
portfolio), turned into my own interactive CV — same idea (a site that demonstrates engineering skill
instead of just listing it), entirely new content, identity, persona, and look. See [Credits](#credits) below.

**Live:** [taherjamali.vercel.app](https://taherjamali.vercel.app)

---

## What this is

A personal portfolio site built incrementally, phase by phase, rather than all at once. It follows
Santiago's original pattern: real project content, an AI chatbot that can talk about that content in depth,
backed by real observability — not a static PDF pretending to be a website.

What's on the site:

- **TJ, my AI, on the first screen.** Ask a question by typing it or just saying it out loud, and TJ answers
  right there, with sources from my CV and case studies. Voice runs on the Gemini Live API. The same
  conversation carries on in a docked chat panel as you scroll.
- **The CV itself:** experience, projects, education, skills and contact, with "Ask TJ" prompts where a
  question is natural.
- **Case studies:** My work and projects, explained in detail.
- **`/ops`:** a password-protected LLMOps dashboard over the chatbot's real traces, evals and RAG stats.

The design system is documented in [`cv-ui/DESIGN.md`](cv-ui/DESIGN.md), and the product brief
in [`cv-ui/PRODUCT.md`](cv-ui/PRODUCT.md).

**How it got here.** The scaffolding came from the original fork — real, working code, just built for
Santiago's content. Phases 1–5b adapted it rather than rebuilding from zero: static content, the text
chatbot with RAG, the split chat service, the eval suite and prompt-injection defense, the `/ops`
dashboard, and voice mode. That adaptation is tracked in [`docs/plans/roadmap.md`](docs/plans/roadmap.md).
Everything after it has its own plan in [`docs/plans/`](docs/plans/):

- Phases 6–7: the case studies
- [UI overhaul](docs/plans/UI-overhaul.md): fixes from a homepage critique
- [Phase 8](docs/plans/phase-8-redesign-assessment-report.md): a redesign that was built, assessed and
  rejected
- [Phase 9](docs/plans/phase-9-redesign-automated-light.md): the redesign that shipped

Each phase goes through the same four stages: investigate the existing code, write a plan, validate the
risky parts with scratch tests, then implement. It lands on its own branch through a reviewed PR.

---

## Tech Stack

![React](https://img.shields.io/badge/React_19-61DAFB?style=flat&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite_7-646CFF?style=flat&logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_v4-06B6D4?style=flat&logo=tailwindcss&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat&logo=vercel&logoColor=white)

See [`docs/adr/001-tech-stack.md`](docs/adr/001-tech-stack.md) for why this stack was chosen (written by
Santiago for the original; still the rationale for what's kept).

---

## Quick Start

This is an npm workspaces monorepo — two physically separate services (`cv-ui/`, `cv-chat-service/`), one
`npm install` from the root sets up both.

```bash
git clone https://github.com/TahJam/cv-taherjamali.git
cd cv-taherjamali
npm install
npm run dev
```

`npm run dev` uses `concurrently` to run both services together with colored, prefixed logs (`[UI]`/`[CHAT]`)
— Vite for `cv-ui` on [localhost:5173](http://localhost:5173), and a small local adapter for
`cv-chat-service` on `:8787` (there's no Vercel CLI installed, so this stands in for `vercel dev`; see
[`cv-chat-service/scripts/dev-server.mjs`](cv-chat-service/scripts/dev-server.mjs) for how it works). The UI's dev server proxies `/api/*` straight to the adapter, so the chat
widget works out of the box once both are running.

### Environment Variables
`cv-chat-service` needs `ANTHROPIC_API_KEY`, `GOOGLE_API_KEY`,
`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `CHAT_SERVICE_SECRET` — see
`cv-chat-service/.env.local.example`. `LANGFUSE_*`/`RESEND_API_KEY` are optional (tracing and jailbreak alerts; the
chat pipeline degrades gracefully without them). To use the `/ops` dashboard locally, also set
`OPS_DASHBOARD_SECRET` (its login password), `CRON_SECRET`, and `ALERT_EMAIL` in `cv-chat-service/.env.local`.

`cv-ui` needs `CHAT_SERVICE_URL` and the same `CHAT_SERVICE_SECRET` —
see `cv-ui/.env.local.example`.

### Checks

```bash
npm run lint                                    # cv-ui's ESLint
npm run build                                   # cv-ui's production build (tsc -b && vite build)
npm run test:ui --workspace=cv-ui               # homepage, chat and voice UI checks (Playwright, chat mocked)
npm run test:articles --workspace=cv-chat-service  # case-study invariants (offline, no API keys)
```

`test:ui` starts its own Vite server and mocks the chat backend and the Gemini Live socket, so it needs no
API keys or running services. It covers the shared conversation, the first screen at 10 screen sizes, AA
contrast under the beam in both colour schemes, and voice (the live caption, the lamp, and what the first
screen allows while voice is on).

The chatbot's eval suite (`npm run evals --workspace=cv-chat-service`) and the RAG content sync
(`rag:sync`) are run by hand against a running chat service. They aren't part of the build. See
[`cv-chat-service/evals/README.md`](cv-chat-service/evals/README.md).

---

## Project Structure

An npm workspaces monorepo — two physically separate deployable services, isolated on purpose (see
[`docs/adr/002-chat-service-isolation.md`](docs/adr/002-chat-service-isolation.md)). Repo root is orchestration
and shared docs only, no app code.

```
package.json                     # root: npm workspaces + concurrently orchestrator ("npm run dev" from here)

cv-ui/                           # Vercel Project 1 — the site
├── src/
│   ├── App.tsx                  # The entire homepage — first screen, then experience, projects, education, skills, contact
│   ├── home/                     # FirstScreen.tsx (night sea, TJ's lamp, inline conversation), AskTJ lines, their CSS
│   ├── cv-data.ts                # Single source of truth for homepage content (incl. "Ask TJ" questions) — edit here
│   ├── chat/                      # ChatProvider.tsx: the one conversation (stream, session, voice) shared by both shells
│   ├── FloatingChat.tsx            # Docked chat shell — "Ask TJ · text or voice" pill and panel
│   ├── useVoiceMode.ts, VoiceOrb.tsx    # Live voice mode (Gemini Live API) — Phase 5b
│   ├── GlobalNav.tsx              # Theme toggle + Home › Page breadcrumb on case studies
│   ├── main.tsx                   # Routes: / (App), /ops (LLMOps dashboard), one per case study, catch-all 404
│   ├── DigitalCvCaseStudy.tsx      # Case study: "Building This Site" (/building-this-site)
│   ├── CareerOpsCaseStudy.tsx      # Case study: "Adapting career-ops" (/career-ops-fork)
│   ├── articles/                   # Case-study infra: registry.ts (data), pages.ts (routes), content files, layout/SEO
│   └── ops/                              # Live LLMOps dashboard frontend — Phase 5a (keeps its own look)
├── api/chat.js                    # Thin proxy — forwards to cv-chat-service with the shared secret
├── api/voice-*.js, rag-search.js   # Thin proxies for voice — same shape, shared secret injected
├── api/ops/[...path].js            # Thin proxy — forwards /api/ops/* to cv-chat-service, no secret injection
├── tests/homepage-ui.test.mjs       # test:ui — Playwright checks, chat and voice mocked
├── DESIGN.md, PRODUCT.md            # Design system ("The Automated Light") and product brief
└── vite.config.ts                  # Dev-only /api/* proxy to the local chat-service adapter

cv-chat-service/                 # Vercel Project 2 — everything AI/chat
├── api/
│   ├── chat.js, _shared/rag.js, _shared/prompt.js    # Live chatbot + RAG pipeline
│   ├── _shared/evaluator.js                            # Shared LLM-as-judge, used by cron + manual script
│   ├── ops/, cron/                                       # Live LLMOps dashboard API — Phase 5a
│   └── voice-*.js, rag-search.js                    # Live voice API — Phase 5b
├── chatbot-prompt.txt              # TJ's system prompt
├── scripts/                         # RAG content pipeline (export-chunks, ingest-rag) + dev-server.mjs adapter
├── evals/                            # 67 eval cases across 9 categories (incl. voice + case-study retrieval)
└── tests/                            # ops contract tests + article-content.test.ts (case-study invariants)

docs/
├── adr/                  # Architecture decision records
└── plans/                 # Adaptation roadmap (Phases 1–5b) + one plan per later phase

reference/santiago-original/    # Untouched copies of pre-rewrite files (App.tsx, i18n.ts, etc.) — never built
```

---

## License

MIT — see the original [cv-santiago](https://github.com/santifer/cv-santiago) repo for license terms, carried
over unchanged.

---

## Credits

This project is forked from [santifer.io](https://santifer.io)
([source](https://github.com/santifer/cv-santiago)), built by **Santiago Fernández**
([@santifer](https://github.com/santifer)). The self-referential AI-chatbot-that-talks-about-
its-owner's-work concept, and a lot of the engineering underneath this site are his. This fork keeps the
pattern and the git history, and replaces the content, persona, and branding with my own as each phase lands.

## Contact

[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/TahJam)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://linkedin.com/in/taher-jamali)
[![Email](https://img.shields.io/badge/Email-EA4335?style=for-the-badge&logo=gmail&logoColor=white)](mailto:taher2152@gmail.com)
