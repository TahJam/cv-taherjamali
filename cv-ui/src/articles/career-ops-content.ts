/**
 * Content for the "Adapting career-ops" case study (/career-ops-fork).
 *
 * Single source of truth for two readers:
 *   - CareerOpsCaseStudy.tsx renders it
 *   - cv-chat-service/scripts/export-chunks.ts chunks it for RAG — one chunk per
 *     `sections.<key>` whose kebab-cased key is in the registry's sectionLabels
 *     (sections without an anchor are skipped, with a warning)
 *
 * Writing rules, enforced by cv-chat-service/tests/article-content.test.ts:
 *   - Never quote a phrase from PROMPT_FINGERPRINTS (rag.js) or the canary
 *     format. RAG can surface this text in an answer, and the output-side leak
 *     detector would then replace a legitimate answer with the leak response.
 *
 * Content rule (docs/plans/phase-7-case-study-career-ops.md §2): this page is about
 * the engineering, not the job search. No evaluation or application counts, no
 * target roles, compensation or location preferences.
 */

export const careerOpsContent = {
  header: {
    kicker: 'Case Study — making an open-source tool my own',
    h1: 'Adapting career-ops: Maintaining a Fork I Actually Depend On',
    subtitle:
      'A Google Sheets sync plugin, two silent data-loss bugs, an updater rebuilt on git merge, and a fork cut down to what it needed — the work of turning someone else\'s codebase into a tool I run every day.',
    date: 'Sep 29, 2026',
    dateISO: '2026-09-29',
    readingTime: '7 min read',
  },
  tldr:
    'career-ops is an open-source job-search pipeline by Santiago Fernández (MIT) that runs inside Claude Code: it evaluates job postings against a CV, scores them, generates tailored ATS-friendly CVs and keeps a markdown tracker. I didn\'t write career-ops — this page is about what I did to my fork of it between July and September 2026: cut it down to a Claude-only, English-only setup (about 19k lines removed), built a Google Sheets sync plugin that can\'t damage the sheet it writes to, found and fixed two bugs that silently overwrote data, and replaced an updater that quietly reverted local edits with one built on git merge, which resolves only the one conflict the fork has already declared (a file it deliberately deleted) and stops on everything else — so the fork can keep pulling upstream without losing its own changes.',
  metaCallout: 'The fork is public on GitHub:',
  repo: { label: 'github.com/TahJam/career-ops-tj', href: 'https://github.com/TahJam/career-ops-tj' },
  heroMetrics: [
    { value: '2', label: 'Silent data-loss bugs', detail: 'found in real use, fixed with regression tests' },
    { value: '199', label: 'Upstream commits merged', detail: 'in an isolated test — stopped only on 8 real conflicts' },
    { value: '66/66', label: 'Updater migration tests', detail: 'for the checkout → merge rewrite' },
    { value: '~19k', label: 'Lines cut', detail: 'unused language modes and CLI routing' },
  ],
  sections: {
    fork: {
      heading: 'Making It Mine',
      body: [
        'Upstream career-ops supports several AI coding CLIs and many languages and markets. That breadth is right for an open-source project and wrong for a single user: every unused mode is extra files the agent may read, extra tokens per run, and extra surface for upstream changes to conflict with. I forked it and cut it down to what one Claude Code user needs.',
        'The rule I held to: remove what doesn\'t apply, but keep the fork mergeable. Deletions are recorded so the updater knows they were deliberate, configuration changes are reversible rather than destructive, and everything I added lives as a plugin or a clearly scoped change rather than edits scattered through upstream\'s files.',
      ],
      points: [
        { title: 'Claude-only, English-only', detail: 'Removed 16 unused language-mode directories, 15 translated READMEs and the routing for other CLIs — about 19k lines that added token cost and complexity with no value for this setup.' },
        { title: 'Configuration audited, not trusted', detail: 'A share of evaluation reports said no scoring profile fit, which traced back to the profile still being the unedited template. Inherited defaults get read before they get relied on.' },
        { title: 'CV templates ported', detail: 'Both the HTML and the LaTeX CV templates now render the Jake\'s Resume layout.' },
      ],
    },
    sheetsSync: {
      heading: 'Google Sheets Sync',
      body: [
        'The tracker is a markdown file; I already keep a Google Sheet with formulas, counters and dropdowns built around it. The plugin mirrors the tracker into that sheet without damaging anything already there — which meant inspecting the live sheet before writing a line of code.',
        'That inspection found four hazards, and the design is built around them. Live formula columns sit between the data columns, so the plugin never writes outside columns A–H and never inserts, deletes or sorts rows — a read-then-write round trip would have replaced live formulas with stale values. Cell-level hyperlinks are invisible to the values API, so links are rewritten as HYPERLINK formulas that survive every future round trip. Date cells feed COUNTIF counters, so writes go in as user-entered values and appended rows get the same date format. The status column has dropdown validation, so a configurable status map emits only allowed values and skips, with a logged reason, any row whose state doesn\'t map.',
      ],
      points: [
        { title: 'Zero-dependency auth', detail: 'Service-account OAuth 2.0 via an RS256-signed JWT in about 40 lines of node:crypto, instead of pulling in the Google API client — which would have been the heaviest dependency in the project.' },
        { title: 'One pure reconciler', detail: 'A single side-effect-free reconciler instead of separate full-sync and delta-sync paths that could drift apart. Rows join on normalized company and role, never on date: the tracker records when a posting was evaluated, the sheet when it was applied to, and the two are legitimately months apart.' },
        { title: 'Safe by default', detail: 'A backup before every write, a dry-run mode, cursor state, and a plan summary ("N rows — X added, Y status updates") before anything is written. After the first real sync, formulas, links, dropdowns and date formats were all verified intact.' },
        { title: 'The gate asked the wrong question', detail: 'After shipping, a status changed in the Go TUI dashboard never reached the sheet. The sync gate trusted a status journal with one writer and four readers, so the dashboard, the merge script, normalization scripts and hand edits were all invisible to it. I replaced it with a value-based gate that compares the sheet\'s current content to the planned rows — correct for every writer, present and future, at the cost of one extra API read per run.' },
        { title: 'Fixed at the source too', detail: 'The Go dashboard now appends to the status log inside the tracker lock, in the same format, and writes nothing on a no-op re-selection — a phantom entry would have corrupted applied-date resolution in two analytics scripts. Covered by a Go test alongside the reconciler suite.' },
      ],
    },
    dataIntegrity: {
      heading: 'Silent Data-Loss Bugs',
      body: [
        'Both bugs had the same shape: nothing errored, and the data was simply wrong afterwards. Both were found by using the tool, not by reading it.',
      ],
      points: [
        { title: 'Fuzzy matching on an unattended write path', detail: 'The tracker\'s auto-merge decided whether a new row duplicated an existing one by token overlap (Jaccard ≥ 0.6), so short but genuinely different job titles matched and one row silently replaced another — twice in one session. The same bug class had already been fixed in the separate, human-run dedup script, but never carried over to the unattended path, which is strictly more dangerous. I switched it to exact normalized matching through a shared helper so the two scripts can\'t drift again, kept fuzzy matching only where a human reviews the result (a wrong suggestion is recoverable, a silent overwrite isn\'t), and added regression tests that reproduce both real incidents.' },
        { title: 'Last writer wins', detail: 'Batch runs that evaluated several roles at the same company wrote every tailored CV to one company-keyed path, so three reports ended up pointing at the same surviving CV. CV paths (HTML, PDF, LaTeX) are now keyed on the report number, and the PDF manifest warns instead of silently evicting another report\'s row. The final sweep caught a worse variant: temporary render payloads with the same defect, where a collision would have rendered another role\'s content under the correct filename. Tests guard the naming convention and the warning, and the remediation pass also corrected a blast radius my own plan had overstated.' },
        { title: 'Empty sections rejected', detail: 'The PDF generator now refuses a CV that renders a section heading with no content, and stripping a trailing empty section keeps its closing tags.' },
      ],
    },
    updater: {
      heading: 'Updater: Checkout → Merge',
      body: [
        'Upstream\'s updater ran git checkout on every path in a fixed list of system files. For a fork, that is silent data loss: I confirmed it against an isolated copy, where it reverted a real customization with no warning and resurrected directories the fork had deliberately deleted.',
        'My first fix — an exclude list plus a standalone prune script — was implemented and tested, then superseded the same day when testing showed the mechanism itself was the problem. The replacement merges against upstream instead: backup branch and WIP stash, fetch, short-circuit if already up to date, then git merge. It auto-resolves only one kind of conflict — upstream changed a file the fork deliberately deleted, on a path listed in the exclude file — and stops on anything else with the list of files. It never guesses.',
      ],
      points: [
        { title: 'A sweep after every merge', detail: 'An unconditional post-merge sweep catches upstream adding new files inside directories the fork excluded, which a conflict check alone would miss.' },
        { title: 'One-step rollback', detail: 'Rollback is a single hard reset to the backup branch, and it refuses to run on a dirty tree.' },
        { title: 'Machinery deleted', detail: 'The old updater re-executed itself to solve a bootstrapping problem — import-closure computation, cross-process environment variables, timeout budgets. A merge doesn\'t have that problem, so all of it went.' },
        { title: 'Verified against real history', detail: '66/66 migration tests, and an isolated merge of 199 upstream commits that merged the fork\'s customized files cleanly and stopped only on 8 genuine content conflicts.' },
      ],
      diagramCaption: 'The only conflict the updater resolves on its own is one the fork has already declared. Everything else stops and asks.',
    },
    batch: {
      heading: 'Token Cost & Batch Reliability',
      body: [
        'Running a pipeline on a Claude usage plan makes token cost a reliability problem: waste doesn\'t just cost more, it kills runs.',
      ],
      points: [
        { title: 'Deferred work nobody needed yet', detail: 'Every evaluation generated a full block of interview prep — 6–10 STAR stories, a case study and red-flag Q&A — for postings that mostly never get that far. I trimmed it to a one-line stub but kept its heading, because a web report view, a parser regex, the batch prompt, a test and every saved report depended on it, and wired the full interview-prep mode to the point where a role actually moves to interview.' },
        { title: 'Batches that finish', detail: 'Large batches were hitting the usage limit and killing 55–70% of workers mid-evaluation. I moved them onto the existing batch runner at a parallelism of 3, fixed a crash in macOS\'s bash 3.2 on empty PID arrays, and pre-extracted each job description with a browser extractor before spawning its worker.' },
      ],
    },
    practice: {
      heading: 'How It Was Built',
      body: [
        'Every change went through the same four stages as this site: investigate the existing code, write a dated plan grounded in what was found, test the risky parts in isolation, then implement. Seven plan documents record the context, the confirmed decisions, the verification and the corrections made along the way — including the updater plan that was superseded the same day.',
      ],
      points: [
        { title: 'Isolated copies first', detail: 'Anything that could damage the real repo or the real sheet — the updater, the first sync — ran against an isolated copy or in dry-run mode before it touched anything real.' },
        { title: 'Scoped PRs', detail: 'Changes were split by concern (plugin, bug fix, templates) so each could be reviewed and reverted on its own.' },
        { title: 'Built with Claude Code', detail: 'Much of this was built with Claude Code as a pair-programming agent — fitting, since career-ops itself runs inside it.' },
      ],
    },
    stack: {
      heading: 'Stack',
      items: [
        { name: 'Node.js', desc: 'ES modules, node:crypto, node:test' },
        { name: 'Go', desc: 'Bubble Tea TUI dashboard' },
        { name: 'Google Sheets API', desc: 'v4, service-account OAuth 2.0' },
        { name: 'git', desc: 'merge, merge-base, conflict status codes' },
        { name: 'Bash', desc: 'Batch runner, macOS bash 3.2' },
        { name: 'Playwright', desc: 'Job-description extraction, PDF rendering' },
        { name: 'LaTeX + HTML', desc: 'CV templates' },
        { name: 'Claude Code', desc: 'Runtime and pair programmer' },
      ],
    },
    lessons: {
      heading: 'Lessons',
      items: [
        { title: 'Compare the actual state, not a proxy for it', detail: 'The sync gate trusted a journal that only one writer used. Comparing the sheet\'s real contents to the plan made it correct for writers that didn\'t exist yet.' },
        { title: 'A fix in one path isn\'t a fix in the codebase', detail: 'The fuzzy-match overwrite had already been fixed in the human-run script. The unattended copy of the same logic was the dangerous one, and nobody had carried the fix over.' },
        { title: 'Be willing to throw away a working fix', detail: 'The exclude-list updater passed its tests. It still treated the symptom, so it went the same day in favor of the merge.' },
        { title: 'Owning a fork means owning its upgrade path', detail: 'Customizations are only worth making if the next upstream pull keeps them. The updater rewrite is what makes every other change on this page durable.' },
      ],
    },
  },
} as const
