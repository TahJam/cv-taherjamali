/**
 * Content for the "Building This Site" case study (/building-this-site).
 *
 * Single source of truth for two readers:
 *   - DigitalCvCaseStudy.tsx renders it
 *   - cv-chat-service/scripts/export-chunks.ts chunks it for RAG — one chunk per
 *     `sections.<key>` whose kebab-cased key is in the registry's sectionLabels
 *     (sections without an anchor are skipped, with a warning)
 *
 * Writing rules, enforced by cv-chat-service/tests/article-content.test.ts:
 *   - Never quote a phrase from PROMPT_FINGERPRINTS (rag.js) or the canary
 *     format. RAG can surface this text in an answer, and the output-side leak
 *     detector would then replace a legitimate answer with the leak response.
 *     Say "prompt caching", not the API field name.
 *   - Describe the defense layers by what they do, not by their lists/patterns.
 */

export const digitalCvContent = {
  header: {
    kicker: 'Case Study — this site (you are using it right now)',
    h1: 'Building This Site: A Production LLM App Behind a Digital CV',
    subtitle:
      'How a forked portfolio became a two-service LLM application: agentic RAG, a 67-case eval suite, six layers of prompt-injection defense, an LLMOps dashboard, and real-time voice.',
    date: 'Sep 24, 2026',
    dateISO: '2026-09-24',
    readingTime: '9 min read',
  },
  tldr:
    'This site is a fork of Santiago Fernández\'s open-source AI portfolio (santifer.io, MIT). I kept the idea — a CV that shows the work instead of listing it — and rebuilt it over six phases in Aug–Sep 2026 into a production LLM app I own end to end: TJ, a chatbot grounded in my real experience that you can talk to by text or voice, split into its own authenticated service, backed by agentic RAG on Supabase pgvector, checked by a 67-case eval suite (latest run 62/67, 93%), defended by six layers of prompt-injection controls, and observed through a password-protected LLMOps dashboard.',
  metaCallout: 'You are inside this system right now. Open the chat and ask TJ how it works — by text or with the mic.',
  heroMetrics: [
    { value: '67', label: 'Eval cases', detail: '93% latest pass rate' },
    { value: '6', label: 'Defense layers', detail: 'prompt injection' },
    { value: '2', label: 'Deployed services', detail: 'UI + chat/AI' },
    { value: '10/10', label: 'Voice tool calls', detail: 'measured before shipping' },
  ],
  sections: {
    architecture: {
      heading: 'Two-Service Architecture',
      body: [
        'The original was one Vercel app with the chatbot\'s API routes living next to the website. I split it into an npm workspaces monorepo with two separately deployed Vercel projects: cv-ui (the React site plus thin proxy functions) and cv-chat-service (every piece of AI code — chat, RAG, voice, the ops API — and every AI secret). The UI never imports anything from the chat service.',
        'Vercel has no private networking between projects, so the boundary is enforced at the application layer: the UI\'s server-side proxies inject a shared secret, and the chat service rejects any request without it before doing any work. The browser never sees the secret, and a leaked chat-service URL is useless on its own.',
      ],
      points: [
        { title: 'Streaming risk, checked first', detail: 'Before building, a two-process test proved a fetch-and-passthrough proxy streams token by token instead of buffering the whole reply. It also surfaced the fix for a documented Vercel production SSE-buffering issue (sending X-Content-Type-Options: nosniff).' },
        { title: 'Local dev without the Vercel CLI', detail: 'A small Node HTTP server wraps the real Fetch-API handlers through a Readable.fromWeb() bridge, and Vite\'s dev proxy injects the shared secret the same way the production proxies do.' },
        { title: 'Recorded as an ADR', detail: 'Why two services rather than three, and why a physical deployment boundary rather than just folders — written down so the decision isn\'t re-argued later.' },
      ],
      diagramCaption: 'Every AI call crosses one authenticated boundary. Voice audio goes straight from the browser to Google; only the token and the tool calls touch the chat service.',
    },
    rag: {
      heading: 'Agentic RAG',
      body: [
        'TJ runs as a streaming Claude Sonnet conversation that decides for itself when to call a search_portfolio tool. Short factual questions are answered from the system prompt; anything that needs detail triggers retrieval.',
        'Retrieval is a four-step pipeline. The query is embedded with Gemini gemini-embedding-2, truncated to 768 dimensions (Matryoshka). Supabase pgvector runs a hybrid search that blends vector similarity (70%) with Postgres full-text ranking (30%). Claude Haiku reranks the top 10 candidates. The surviving chunks become the answer\'s grounding and the source badges under it, which link to the exact section they came from.',
      ],
      points: [
        { title: 'Contextual retrieval at ingest', detail: 'Before embedding, Haiku writes a one-to-two-sentence summary of each chunk and prepends it, so a chunk that says "reached 98%" still retrieves for a question about evals.' },
        { title: 'Embeddings moved from OpenAI to Gemini', detail: 'Model choice, schema and end-to-end retrieval were checked with scratch scripts first; after the swap the OpenAI dependency was removed entirely.' },
        { title: 'Bugs caught before users saw them', detail: 'A chunking bug that produced empty header-only chunks, and a contact email the model invented during pre-ship testing, traced back to details being injected per request instead of living in the prompt.' },
        { title: 'Versioned prompts, priced requests', detail: 'The system prompt is versioned in Langfuse with a local-file fallback, and every request is costed by stage: tool decision, reranking, generation.' },
      ],
    },
    evalsDefense: {
      heading: 'Evals & Injection Defense',
      body: [
        'A public chatbot that speaks for you gets attacked, so quality and safety are measured, not assumed. The eval suite has 67 cases across nine categories — factual accuracy, persona, boundaries, response quality, safety, multi-turn, RAG quality, source attribution and voice — scored with a mix of deterministic assertions and a Claude Haiku LLM-as-judge. The latest run passed 62 of 67 (93%); an earlier 56-case version of the suite has passed clean.',
        'Defense is layered so that no single check has to be perfect:',
      ],
      layers: [
        { title: '1. Intent classification', detail: 'Incoming messages are tagged for known jailbreak and extraction patterns before the model sees them.' },
        { title: '2. Per-request canary', detail: 'A random marker is planted in every request\'s context. If it ever appears in output, the reply is blocked.' },
        { title: '3. Prompt fingerprinting', detail: 'Output is scanned for distinctive phrases from the system prompts — text and voice — to catch a leak even when it\'s paraphrased around the canary.' },
        { title: '4. Anti-extraction instructions', detail: 'The prompt itself tells the model how to refuse requests for its instructions without breaking character.' },
        { title: '5. Online scoring', detail: 'A daily Vercel Cron job scores recent production conversations with an LLM-as-judge and emails an alert on suspected jailbreaks or low safety scores.' },
        { title: '6. Adversarial testing', detail: 'An automated red-team script generates attacks against the live service and records which ones get through.' },
      ],
      points: [
        { title: 'Fixing the harness, not the target', detail: 'After the service split, the eval scripts silently got 401s (stale port, missing auth header). When three tests later failed, I read the actual responses first: the assertions penalized behavior the prompt asks for, so the tests were fixed, not the chatbot.' },
        { title: 'One judge, not two', detail: 'Two drifting copies of the LLM-as-judge evaluator — one for the cron job, one for the manual script — were merged into a shared module, and the cron job got the schedule entry it had never had.' },
      ],
    },
    ops: {
      heading: 'LLMOps Dashboard',
      body: [
        'A password-protected /ops dashboard reads live Langfuse and Supabase data through seven API endpoints: conversations and traces, per-trace detail, costs, RAG statistics, eval results, prompt versions and security events. It\'s how I find out what visitors actually ask, what it costs, and whether anything is being probed.',
      ],
      points: [
        { title: 'Two failures that only exist in production', detail: 'The dashboard\'s API calls are same-origin, but only the chat service had those routes, so every call would have 404\'d; fixed with a catch-all proxy. Separately, client-side routes 404\'d on direct navigation because Vite\'s dev server falls back to index.html and Vercel doesn\'t; fixed with a dedicated 404.html build entry. Neither can be reproduced locally.' },
        { title: 'Snapshot bugs', detail: 'The eval-snapshot generator had a regex that always produced an empty failed-tests list, and a leftover data dimension from the original\'s bilingual design would have crashed the Overview tab.' },
        { title: 'Verified in a browser', detail: '85/85 contract tests plus a Playwright walkthrough of login and every tab against real data.' },
      ],
    },
    voice: {
      heading: 'Voice Mode',
      body: [
        'The mic button in the chat header opens a real-time voice conversation with TJ. I moved it from OpenAI Realtime to Google\'s Gemini Live API (gemini-3.1-flash-live-preview, voice Charon). Investigation showed this was a provider swap rather than a redesign, because both support the same pattern: the server mints a short-lived token and the browser holds the WebSocket directly.',
        'The token carries the entire session config — model, system prompt, tools, voice and transcription — locked in server-side. No audio passes through my backend, the prompt never reaches the browser, and a hostile client can\'t override any of it. When TJ needs details it calls the same RAG backend the text chat uses, and whatever you said by voice is folded back into the text conversation when you hang up, so the two modes are one conversation.',
      ],
      points: [
        { title: 'Tool calling measured first', detail: 'The Live models recommended for tool-heavy work were deprecated, leaving native-audio models reported as weaker tool callers. I measured 10/10 correct tool calls on real spoken questions before committing.' },
        { title: 'Wrong pitch, fixed', detail: 'Audio is asymmetric — 16 kHz in, 24 kHz out. The original code hard-coded 24 kHz in five places, which plays back at the wrong pitch; the two rates are now separate named constants.' },
        { title: 'Exact costs', detail: 'Cost comes from the per-modality token counts Gemini reports, with a duration-based fallback because that message isn\'t guaranteed to arrive before a session ends.' },
      ],
    },
    security: {
      heading: 'Security Hardening',
      body: [
        'Adapting someone else\'s code meant auditing it. These were found and fixed along the way, each before it could be exploited:',
      ],
      points: [
        { title: 'An unauthenticated RAG endpoint', detail: 'The voice search endpoint billed Anthropic, Gemini and Supabase on every call with no auth at all. It and the voice-trace endpoint are now behind the shared secret.' },
        { title: 'A rate limiter that failed open', detail: 'Its backing table didn\'t exist, so voice sessions were unlimited with no error anywhere. The table is now provisioned, locked down with row-level security (RLS), and sessions are capped per day.' },
        { title: 'A wipeable vector store', detail: 'RLS was off and database functions were executable with the public anon key, so anyone holding that key could have deleted the RAG index. RLS is on and those grants are revoked.' },
        { title: 'Defense coverage for voice', detail: 'The prompt-leak detector only knew the text prompt. It now covers the voice prompt too.' },
        { title: 'CSP for the new provider', detail: 'The Content-Security-Policy connect-src moved from OpenAI to Google. A mistake there is invisible in local dev, because Vite doesn\'t apply the deployment\'s headers.' },
      ],
    },
    practice: {
      heading: 'How It Was Built',
      body: [
        'Every phase went through the same four stages: investigate the existing code, write a plan grounded in what was actually found, test the risky assumptions with scratch prototypes, then implement — turning the scratch scripts into real tests. Several production gaps in this article were caught at the plan or test stage rather than after deploy.',
      ],
      points: [
        { title: 'Structured logging on two runtimes', detail: 'Vercel\'s Edge runtime can\'t load Pino, so edge handlers use a dependency-free logger that emits Pino\'s exact output shape, and Node contexts use real Pino with secret redaction. One pino-pretty pipe reads both.' },
        { title: 'Phases, in order', detail: 'Content and branding → text chatbot with RAG → the service split → evals and injection defense → the /ops dashboard → voice mode → this case study.' },
      ],
    },
    stack: {
      heading: 'Stack',
      items: [
        { name: 'React 19 + Vite', desc: 'TypeScript (strict), Tailwind v4' },
        { name: 'Vercel', desc: 'Edge + Node functions, Cron, two projects' },
        { name: 'Claude', desc: 'Sonnet for chat, Haiku for reranking and judging' },
        { name: 'Gemini', desc: 'Embeddings and the Live API for voice' },
        { name: 'Supabase', desc: 'Postgres, pgvector, full-text search, RLS' },
        { name: 'Langfuse', desc: 'Tracing and prompt versioning' },
        { name: 'Pino', desc: 'Structured logs on Edge and Node' },
        { name: 'Playwright', desc: 'Browser verification of every phase' },
      ],
    },
    lessons: {
      heading: 'Lessons',
      items: [
        { title: 'Production is a different environment, not a bigger one', detail: 'Two bugs in this project — the missing ops proxy and the 404 status on client routes — could not be reproduced in local dev at all, and the CSP change would have been a third if it hadn\'t been caught in review. Now the first question for any change is "what does Vercel do that Vite doesn\'t?"' },
        { title: 'Fail-open code needs a test that proves it\'s closed', detail: 'The rate limiter and the unauthenticated endpoint both "worked" — nothing errored. The only way to notice was to go looking.' },
        { title: 'Test the harness before trusting the result', detail: 'A 401 and a wrong assertion both look like a failing chatbot. Reading the actual responses before fixing anything saved rewriting a prompt that was fine.' },
        { title: 'Forking is a head start, not a shortcut', detail: 'Keeping working code and adapting it phase by phase beat a rewrite — but only because each phase audited what it inherited instead of trusting it.' },
      ],
    },
  },
} as const
