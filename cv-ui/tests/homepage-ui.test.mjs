// Homepage UI checks (docs/plans/UI-overhaul.md, step 1). Starts its own Vite dev server and drives
// it with Playwright; the chat backend is mocked through route interception, so no API keys or
// cv-chat-service are needed.  Run: npm run test:ui --workspace=cv-ui
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const root = fileURLToPath(new URL('..', import.meta.url))
const DESKTOP = { width: 1440, height: 900 }
const PHONE = { width: 390, height: 844 }
const LAUNCHER = 'button[aria-label^="Ask TJ"]'
const PILL = '[aria-controls="home-toc-menu"]'

let server, browser, BASE

before(async () => {
  server = await createServer({ root, logLevel: 'error', server: { port: 5299, strictPort: false } })
  await server.listen()
  BASE = server.resolvedUrls.local[0].replace(/\/$/, '')
  browser = await chromium.launch()
})

after(async () => {
  await browser?.close()
  await server?.close()
})

async function open(path = '/', { viewport = DESKTOP, reducedMotion = 'no-preference' } = {}) {
  const ctx = await browser.newContext({ viewport, colorScheme: 'dark', reducedMotion })
  const page = await ctx.newPage()
  await page.goto(BASE + path)
  await page.waitForLoadState('networkidle')
  return { ctx, page }
}

const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

for (const [name, viewport] of [['desktop', DESKTOP], ['phone', PHONE]]) {
  test(`section pill (${name}): clear of the chat launcher, keyboard-operable, tracks the section`, async () => {
    const { ctx, page } = await open('/', { viewport })
    try {
      await page.evaluate(() => document.getElementById('projects').scrollIntoView())
      const pill = page.locator(PILL)
      await pill.waitFor()
      const box = await pill.boundingBox()
      for (const other of [LAUNCHER, 'button[aria-label="Toggle theme"]']) {
        assert.ok(!overlaps(box, await page.locator(other).boundingBox()), `pill overlaps ${other}`)
      }
      const onTop = await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('[aria-controls="home-toc-menu"]'),
        [box.x + box.width / 2, box.y + box.height / 2])
      assert.ok(onTop, 'something covers the pill')

      await pill.click()
      assert.equal(await pill.getAttribute('aria-expanded'), 'true')
      assert.ok(await page.evaluate(() => !!document.activeElement?.closest('#home-toc-menu')), 'focus not moved into the menu')
      await page.keyboard.press('Escape')
      await page.locator('#home-toc-menu').waitFor({ state: 'detached' })
      assert.ok(await page.evaluate(() => document.activeElement?.getAttribute('aria-controls') === 'home-toc-menu'), 'focus not returned to the pill')

      await pill.click()
      await page.locator('#home-toc-menu button', { hasText: 'Skills' }).click()
      await page.waitForFunction(() => /Skills/.test(document.querySelector('[aria-controls="home-toc-menu"]')?.textContent ?? ''))
    } finally { await ctx.close() }
  })
}

for (const path of ['/', '/building-this-site']) {
  test(`skip link on ${path} is the first tab stop and skips the theme toggle`, async () => {
    const { ctx, page } = await open(path)
    try {
      await page.keyboard.press('Tab')
      assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), 'Skip to content')
      await page.keyboard.press('Enter')
      await page.keyboard.press('Tab')
      assert.notEqual(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Toggle theme')
    } finally { await ctx.close() }
  })
}

test('print hides the floating chrome', async () => {
  const { ctx, page } = await open('/')
  try {
    await page.emulateMedia({ media: 'print' })
    const visible = await page.evaluate(() =>
      ['button[aria-label="Toggle theme"]', 'button[aria-label^="Ask TJ"]', 'a[href="#main-content"]']
        .filter((sel) => { const el = document.querySelector(sel); return el && el.getBoundingClientRect().width > 0 }))
    assert.deepEqual(visible, [])
  } finally { await ctx.close() }
})

test('reduced motion: content is never hidden, the pulse ring is gone', async () => {
  const { ctx, page } = await open('/', { reducedMotion: 'reduce' })
  try {
    await page.waitForTimeout(1200)
    const hidden = await page.evaluate(() => [...document.querySelectorAll('section h2, footer h2')].filter((h) => {
      for (let n = h; n; n = n.parentElement) if (getComputedStyle(n).opacity === '0') return true
      return false
    }).length)
    assert.equal(hidden, 0, 'a section heading is at opacity 0')
    assert.equal(await page.locator(`${LAUNCHER} div.border-primary`).count(), 0, 'pulse ring rendered')
  } finally { await ctx.close() }
})

test('a failed chat message offers retry and email; retry re-sends with clean history', async () => {
  const { ctx, page } = await open('/')
  try {
    let fail = true
    const bodies = []
    await page.route('**/api/chat', (route) => {
      bodies.push(JSON.parse(route.request().postData() ?? '{}'))
      return fail
        ? route.fulfill({ status: 500, body: 'boom' })
        : route.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream' }, body: 'data: {"text":"Here is the answer."}\n\ndata: [DONE]\n\n' })
    })
    await page.locator(LAUNCHER).click()
    await page.locator('input[aria-label="Type your question..."]').fill('What does Taher do?')
    await page.keyboard.press('Enter')

    const retry = page.getByRole('button', { name: 'Try again' })
    await retry.waitFor()
    assert.ok(await page.locator('[role="dialog"] a', { hasText: 'Email Taher instead' }).isVisible())

    fail = false
    await retry.click()
    await page.locator('[role="dialog"]', { hasText: 'Here is the answer.' }).waitFor()
    assert.equal(await page.locator('[role="dialog"] .justify-end').count(), 1, 'question duplicated in the thread')
    const sent = bodies.at(-1).messages
    assert.equal(sent.filter((m) => m.role === 'user').length, 1, 'question duplicated in the API history')
    assert.ok(!sent.some((m) => /didn.t go through/.test(m.content)), 'error text sent to the API')
    assert.equal(await retry.count(), 0, 'retry still shown after success')
  } finally { await ctx.close() }
})

test('the hero headline is static text', async () => {
  const { ctx, page } = await open('/')
  try {
    const samples = new Set()
    for (let i = 0; i < 5; i++) {
      samples.add(await page.locator('h1').textContent())
      await page.waitForTimeout(800)
    }
    assert.equal(samples.size, 1, `h1 changed: ${[...samples].join(' | ')}`)
  } finally { await ctx.close() }
})

test('phone first viewport: nothing fixed covers the hero links, and the hero CTA opens the chat', async () => {
  const { ctx, page } = await open('/', { viewport: PHONE })
  try {
    assert.equal(await page.locator(LAUNCHER).count(), 0, 'launcher shown while the hero CTA is on screen')
    await page.locator('[data-chat-cta]').click()
    await page.locator('[role="dialog"]').waitFor()
    await page.getByRole('button', { name: 'Close chat', exact: true }).click()
    await page.evaluate(() => document.getElementById('experience').scrollIntoView())
    await page.locator(LAUNCHER).waitFor()
  } finally { await ctx.close() }
})

// Page → chat handoff (open-chat.ts; phase 8 plan, T4): a handed-over question is sent exactly once,
// from closed, from open, mid-reply and on a double dispatch; no question just opens the panel.
async function handoff({ hold = false } = {}) {
  const { ctx, page } = await open('/')
  const asked = []
  let release
  const gate = new Promise((r) => { release = r })
  await page.route('**/api/chat', async (route) => {
    asked.push(JSON.parse(route.request().postData() ?? '{}').messages.at(-1).content)
    if (hold && asked.length === 1) await gate
    return route.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream' }, body: `data: {"text":"Answer ${asked.length}."}\n\ndata: [DONE]\n\n` })
  })
  const ask = (q) => page.evaluate((q) => window.dispatchEvent(new CustomEvent('tj:open-chat', q ? { detail: { query: q } } : undefined)), q)
  const answered = (n) => page.locator('[role="dialog"]', { hasText: `Answer ${n}.` }).waitFor()
  return { ctx, page, asked, release, ask, answered }
}

test('handoff from closed: opens the chat and sends the question once', async () => {
  const { ctx, page, asked, ask, answered } = await handoff()
  try {
    await ask("What are Taher's most notable projects?")
    await answered(1)
    await page.waitForTimeout(400)
    assert.deepEqual(asked, ["What are Taher's most notable projects?"])
    assert.equal(await page.locator('[role="dialog"] .justify-end').count(), 1)
  } finally { await ctx.close() }
})

test('handoff while open and idle: sends once', async () => {
  const { ctx, page, asked, ask, answered } = await handoff()
  try {
    await page.locator(LAUNCHER).click()
    await page.locator('[role="dialog"]').waitFor()
    await ask('Why should I hire Taher?')
    await answered(1)
    await page.waitForTimeout(400)
    assert.deepEqual(asked, ['Why should I hire Taher?'])
  } finally { await ctx.close() }
})

test('handoff mid-reply: the question waits for the reply, then is sent exactly once', async () => {
  const { ctx, page, asked, release, ask, answered } = await handoff({ hold: true })
  try {
    await ask('First question?')
    await page.waitForFunction(() => document.querySelectorAll('[role="dialog"] .justify-end').length === 1)
    await ask('Second question?')
    await page.waitForTimeout(500)
    assert.deepEqual(asked, ['First question?'], 'sent while the first reply was in flight')
    release()
    await answered(2)
    await page.waitForTimeout(400)
    assert.deepEqual(asked, ['First question?', 'Second question?'])
    const bubbles = (await page.locator('[role="dialog"] .justify-end').allTextContents()).map((t) => t.trim())
    assert.deepEqual(bubbles, ['First question?', 'Second question?'])
  } finally { await ctx.close() }
})

test('handoff: a double dispatch sends once, and no question only opens the panel', async () => {
  const { ctx, page, asked, ask, answered } = await handoff()
  try {
    await ask()
    await page.locator('[role="dialog"]').waitFor()
    await page.waitForTimeout(400)
    assert.deepEqual(asked, [], 'opening without a question sent something')
    await page.evaluate(() => {
      for (let i = 0; i < 2; i++) window.dispatchEvent(new CustomEvent('tj:open-chat', { detail: { query: 'Same?' } }))
    })
    await answered(1)
    await page.waitForTimeout(500)
    assert.deepEqual(asked, ['Same?'])
  } finally { await ctx.close() }
})

// The conversation lives in ChatProvider (phase 9, D1), so closing the panel only closes the panel: a reply
// still streaming finishes, and is there when the panel (or the first screen) shows the thread again.
test('closing the panel mid-reply does not drop the reply', async () => {
  const { ctx, page, release, ask, answered } = await handoff({ hold: true })
  try {
    await ask('First question?')
    await page.waitForFunction(() => document.querySelectorAll('[role="dialog"] .justify-end').length === 1)
    await page.locator('button[aria-label="Close chat with TJ"]').click()
    await page.locator('[role="dialog"]').waitFor({ state: 'detached' })
    release()
    await page.waitForTimeout(600)
    await page.locator(LAUNCHER).click()
    await answered(1)
  } finally { await ctx.close() }
})
