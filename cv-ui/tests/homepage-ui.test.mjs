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
const HERO_INPUT = 'input[aria-label="Ask TJ about Taher\'s work"]'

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

/** The docked pill takes over from the first screen's own chat once that scrolls away; open the panel there. */
async function openPanel(page) {
  await page.evaluate(() => document.getElementById('experience').scrollIntoView())
  await page.locator(LAUNCHER).click()
  await page.locator('[role="dialog"]').waitFor()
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
    await openPanel(page)
    await page.locator('input[aria-label="Type your question..."]').fill('What does Taher do?')
    await page.keyboard.press('Enter')

    const retry = page.locator('[role="dialog"]').getByRole('button', { name: 'Try again' }) // the first screen shows the same thread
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

test('phone first viewport: the first screen answers in place, nothing fixed covers it, and the docked pill takes over below it', async () => {
  const { ctx, page } = await open('/', { viewport: PHONE })
  try {
    await page.route('**/api/chat', (route) => route.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream' }, body: 'data: {"text":"Here is the answer."}\n\ndata: [DONE]\n\n' }))
    assert.equal(await page.locator(LAUNCHER).count(), 0, 'docked pill shown while the first screen is on screen')
    for (const sel of [HERO_INPUT, '.fs-btn-talk']) {
      const box = await page.locator(sel).boundingBox()
      assert.ok(box.y + box.height <= PHONE.height, `${sel} below the fold`)
      const onTop = await page.evaluate(([s, x, y]) => !!document.elementFromPoint(x, y)?.closest(s), [sel, box.x + box.width / 2, box.y + box.height / 2])
      assert.ok(onTop, `something covers ${sel}`)
    }
    await page.locator(HERO_INPUT).fill('What did Taher build at Apple?')
    await page.keyboard.press('Enter')
    await page.locator('.fs-exchange', { hasText: 'Here is the answer.' }).waitFor()
    assert.equal(await page.locator('[role="dialog"]').count(), 0, 'asking on the first screen opened the panel')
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
    await openPanel(page)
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
    await openPanel(page)
    await answered(1)
  } finally { await ctx.close() }
})

// ---------------------------------------------------------------------------------------------------------
// The first screen (phase 9, the Automated Light). Its chat and the docked panel share one conversation
// (ChatProvider); the layout flows so it holds at every common size (T9); its text keeps AA wherever the
// beam is (T2). docs/plans/phase-9-redesign-automated-light.md
// ---------------------------------------------------------------------------------------------------------
async function shared({ hold = false } = {}) {
  const { ctx, page } = await open('/')
  const asked = []; const tokens = []; const bodies = []
  let release; const gate = new Promise((r) => { release = r })
  await page.route('**/api/chat', async (route) => {
    const body = JSON.parse(route.request().postData() ?? '{}')
    bodies.push(body); asked.push(body.messages.at(-1).content)
    if (hold && asked.length === 1) await gate
    const n = asked.length // several chunks, so the word-by-word drain runs while both shells render
    return route.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream' },
      body: `data: {"text":"Answer "}\n\ndata: {"text":"${n}"}\n\ndata: {"text":"."}\n\ndata: [DONE]\n\n` })
  })
  await page.route('**/api/voice-token', (route) => { tokens.push(1); return route.fulfill({ status: 429, contentType: 'application/json', body: '{"error":"rate_limited"}' }) })
  const firstScreenHas = (text) => page.locator('.fs-exchange', { hasText: text }).waitFor()
  const panelHas = (text) => page.locator('[role="dialog"]', { hasText: text }).waitFor()
  const askFirstScreen = async (q) => { await page.locator(HERO_INPUT).fill(q); await page.locator('.fs-ask button[type="submit"]').click() }
  return { ctx, page, asked, tokens, bodies, release, firstScreenHas, panelHas, askFirstScreen }
}

test('asked on the first screen: TJ answers there, and the panel shows the same thread', async () => {
  const { ctx, page, asked, firstScreenHas, panelHas, askFirstScreen } = await shared()
  try {
    await askFirstScreen('What did Taher build at Apple?')
    await firstScreenHas('Answer 1.')
    assert.equal(await page.locator('[role="dialog"]').count(), 0, 'the panel opened')
    await openPanel(page)
    await panelHas('Answer 1.')
    const bubbles = (await page.locator('[role="dialog"] .justify-end').allTextContents()).map((t) => t.trim())
    assert.deepEqual(bubbles, ['What did Taher build at Apple?'])
    assert.deepEqual(asked, ['What did Taher build at Apple?'])
  } finally { await ctx.close() }
})

test('asked in the panel: the first screen shows it, and its follow-up carries the history', async () => {
  const { ctx, page, asked, bodies, firstScreenHas, askFirstScreen } = await shared()
  try {
    await openPanel(page)
    await page.locator('input[aria-label="Type your question..."]').fill('Why should I hire Taher?')
    await page.keyboard.press('Enter')
    await page.locator('[role="dialog"]', { hasText: 'Answer 1.' }).waitFor()
    await page.locator('button[aria-label="Close chat with TJ"]').click()
    await page.evaluate(() => window.scrollTo(0, 0))
    await firstScreenHas('Why should I hire Taher?')
    await askFirstScreen('And his projects?')
    await firstScreenHas('Answer 2.')
    assert.deepEqual(asked, ['Why should I hire Taher?', 'And his projects?'])
    assert.deepEqual(bodies.at(-1).messages.map((m) => m.content), ['Why should I hire Taher?', 'Answer 1.', 'And his projects?'])
    // more than one exchange: the first screen offers the whole conversation
    await page.getByRole('button', { name: 'See the whole conversation' }).click()
    await page.locator('[role="dialog"]').waitFor()
  } finally { await ctx.close() }
})

test("a suggested question leaves the visitor's half-typed question in the field", async () => {
  const { ctx, page, asked } = await shared()
  try {
    await page.locator(HERO_INPUT).fill('What did he ship')
    await page.locator('.fs-suggest button').first().click()
    await page.locator('.fs-exchange', { hasText: 'Answer 1' }).waitFor()
    assert.equal(asked.length, 1)
    assert.equal(await page.locator(HERO_INPUT).inputValue(), 'What did he ship', 'the draft was wiped')
    // the field's own question still clears it once sent
    await page.locator('.fs-ask button[type="submit"]').click()
    await page.locator('.fs-exchange', { hasText: 'Answer 2' }).waitFor()
    assert.equal(asked.at(-1), 'What did he ship')
    assert.equal(await page.locator(HERO_INPUT).inputValue(), '', 'a sent question stayed in the field')
  } finally { await ctx.close() }
})

test('while a reply streams, neither place can send over it; a handoff still waits and sends once', async () => {
  const { ctx, page, asked, release, askFirstScreen, firstScreenHas } = await shared({ hold: true })
  try {
    await askFirstScreen('First?')
    await page.waitForFunction((sel) => document.querySelector(sel)?.disabled === true, HERO_INPUT)
    await openPanel(page)
    assert.ok(await page.locator('input[aria-label="Type your question..."]').isDisabled(), 'panel input enabled mid-reply')
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('tj:open-chat', { detail: { query: 'Second?' } })))
    await page.waitForTimeout(400)
    assert.deepEqual(asked, ['First?'])
    release()
    await firstScreenHas('Answer 2.')
    await page.waitForTimeout(300)
    assert.deepEqual(asked, ['First?', 'Second?'])
  } finally { await ctx.close() }
})

test('a reload restores the thread on the first screen', async () => {
  const { ctx, page, firstScreenHas, askFirstScreen } = await shared()
  try {
    await askFirstScreen('What did Taher build at Apple?')
    await firstScreenHas('Answer 1.')
    await page.waitForTimeout(300)
    await page.reload(); await page.waitForLoadState('networkidle')
    await firstScreenHas('Answer 1.')
  } finally { await ctx.close() }
})

test('voice: one session whichever place starts it, and the other place shows it', async () => {
  const { ctx, page, tokens } = await shared()
  try {
    await page.locator('.fs-btn-talk').click()
    await page.locator('.fs-voice-error', { hasText: '3 voice sessions per day' }).waitFor()
    await openPanel(page)
    await page.locator('[role="dialog"] [role="alert"]', { hasText: '3 voice sessions per day' }).waitFor()
    assert.equal(await page.locator('[role="dialog"] button[aria-label="Talk to TJ"]').count(), 0, 'panel offers a second voice start')
    assert.equal(tokens.length, 1, `voice-token requested ${tokens.length} times`)
    // after the error clears, both places return to text together
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.locator('.fs-btn-talk').waitFor({ timeout: 6000 })
  } finally { await ctx.close() }
})

/**
 * A scripted Gemini Live session: Chromium's fake microphone, the token and trace endpoints mocked, and the
 * Live socket answered by the test itself. `reply()` sends one whole reply at once (transcript, audio,
 * generationComplete, turnComplete), the way the real API finishes generating long before playback ends.
 */
async function voiceSession({ initScript } = {}) {
  // --disable-audio-output plays into a fake sink with its own clock. On the real device the audio clock
  // stalls whenever the machine's audio does, and these tests time the caption and the lamp against it.
  const voiceBrowser = await chromium.launch({
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--disable-audio-output'],
  })
  const ctx = await voiceBrowser.newContext({ viewport: DESKTOP, colorScheme: 'dark', permissions: ['microphone'] })
  const page = await ctx.newPage()
  if (initScript) await page.addInitScript(initScript)
  await page.route('**/api/voice-token', (route) => route.fulfill({ contentType: 'application/json', body: '{"token":"t","traceId":"x"}' }))
  await page.route('**/api/voice-trace', (route) => route.fulfill({ contentType: 'application/json', body: '{}' }))
  let live, setupDone
  const ready = new Promise((resolve) => { setupDone = resolve })
  await page.routeWebSocket(/generativelanguage\.googleapis\.com/, (ws) => {
    live = ws
    ws.onMessage((m) => { if (String(m).includes('"setup"')) { ws.send(JSON.stringify({ setupComplete: {} })); setupDone() } })
  })
  await page.goto(BASE + '/')
  await page.waitForLoadState('networkidle')
  const start = async () => { await page.locator('.fs-btn-talk').click(); await ready }
  /** One reply of `seconds` of audio: silence, or a loud tone so the output level is near its maximum. */
  const reply = (text, { seconds = 4, tone = false } = {}) => {
    const CHUNKS = 8
    const samples = (24000 * seconds) / CHUNKS
    const pcm = Buffer.alloc(samples * 2)
    if (tone) for (let i = 0; i < samples; i++) pcm.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / 24000) * 26000), i * 2)
    const chunk = pcm.toString('base64') // PCM16 @ 24 kHz
    live.send(JSON.stringify({ serverContent: { outputTranscription: { text } } }))
    for (let i = 0; i < CHUNKS; i++) {
      live.send(JSON.stringify({ serverContent: { modelTurn: { parts: [{ inlineData: { mimeType: 'audio/pcm;rate=24000', data: chunk } }] } } }))
    }
    live.send(JSON.stringify({ serverContent: { generationComplete: true } }))
    live.send(JSON.stringify({ serverContent: { turnComplete: true } }))
  }
  return { page, start, reply, close: () => voiceBrowser.close() }
}

const SPOKEN = 'At Apple I built a pentesting agent that scans the platform, decides which model to trust for each finding, and writes up what it found for the team.'

test("voice caption: TJ's words stay on the first screen until his audio ends, not just until the model stops generating", async () => {
  // Gemini Live finishes generating a reply long before it finishes playing it. The caption used to clear on
  // generationComplete, so it vanished a second or two into the answer while TJ kept talking.
  const { page, start, reply, close } = await voiceSession()
  try {
    await start()
    reply(SPOKEN)
    const caption = page.locator('.fs-live-words')
    await page.locator('.fs[data-voice="speaking"]').waitFor()
    await page.waitForTimeout(1500)
    const early = (await caption.textContent()).trim()
    assert.ok(early.length > 0, 'caption cleared while TJ was still speaking')
    await page.waitForTimeout(1500)
    const later = (await caption.textContent()).trim()
    assert.ok(later.length > 0, 'caption cleared before the audio ended')
    assert.notEqual(later, early, 'caption stopped revealing words mid-reply')
    // once the audio has played out, the caption clears and TJ listens again
    await page.locator('.fs[data-voice="listening"]').waitFor({ timeout: 4000 })
    assert.equal((await caption.textContent()).trim(), '', 'caption left over after the reply ended')
  } finally { await close() }
})

test('voice on: the first screen takes no typed questions until voice ends, and announces only the status', async () => {
  // The voice session never sees a typed exchange, and its transcript joins the thread when it ends, so a
  // question typed mid-voice would sit before spoken exchanges that happened first.
  const { page, start, close } = await voiceSession()
  try {
    await start()
    assert.ok(await page.locator(HERO_INPUT).isDisabled(), 'field accepts typing during voice')
    assert.ok(await page.locator('.fs-ask button[type="submit"]').isDisabled(), 'Ask is enabled during voice')
    // only the status line is a live region; the caption, rewritten almost every frame, is not announced
    assert.equal(await page.locator('.fs-live-status').getAttribute('aria-live'), 'polite', 'voice status is not announced')
    assert.equal(await page.locator('.fs-live-words').evaluate((el) => !!el.closest('[aria-live]')), false, 'the rolling caption sits in a live region')
    await page.locator('.fs-btn-end').click()
    await page.locator(HERO_INPUT).fill('And his projects?')
    assert.ok(await page.locator('.fs-ask button[type="submit"]').isEnabled(), 'Ask stays off after voice ends')
  } finally { await close() }
})

test('no voice support: the first screen offers typing only, like the panel', async () => {
  const { page, close } = await voiceSession({ initScript: () => Object.defineProperty(navigator, 'mediaDevices', { value: undefined }) })
  try {
    assert.equal(await page.locator('.fs-btn-talk').count(), 0, 'Talk to TJ offered without a microphone API')
    assert.ok(await page.locator(HERO_INPUT).isEnabled(), 'the field is off without voice support')
  } finally { await close() }
})

test("voice lamp: the lamp follows TJ's voice level while the caption re-renders the first screen", async () => {
  // The level loop used to restart from zero on every render, and the caption re-renders almost every frame
  // while TJ speaks, so --out never got far above zero and the lamp barely swelled.
  const { page, start, reply, close } = await voiceSession()
  try {
    await start()
    reply(SPOKEN, { tone: true })
    await page.locator('.fs[data-voice="speaking"]').waitFor()
    const peak = await page.evaluate(() => new Promise((resolve) => {
      const root = document.querySelector('.fs')
      let max = 0
      const until = performance.now() + 2000
      const sample = () => {
        max = Math.max(max, parseFloat(root.style.getPropertyValue('--out')) || 0)
        if (performance.now() < until) requestAnimationFrame(sample)
        else resolve(max)
      }
      requestAnimationFrame(sample)
    }))
    assert.ok(peak > 0.8, `lamp output level peaked at ${peak.toFixed(3)} on a full-scale tone`)
  } finally { await close() }
})

test('the first screen holds together at common sizes: no overlaps, and Talk to TJ above the fold', async () => {
  const sizes = [[1920, 1080], [1440, 900], [1366, 768], [1280, 720], [1024, 768], [768, 1024], [414, 896], [390, 844], [375, 667], [360, 740]]
  for (const [width, height] of sizes) {
    const { ctx, page } = await open('/', { viewport: { width, height } })
    try {
      await page.evaluate(() => document.fonts.ready)
      const r = await page.evaluate(() => {
        const vis = (e) => e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0
        const textBox = (e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect() }
        const box = {}
        for (const [k, s] of Object.entries({ nav: '.fs-nav', h1: '.fs h1', summary: '.fs-summary', tj: '.fs-tj', ask: '.fs-ask', byline: '.fs-byline' })) {
          const e = document.querySelector(s)
          if (vis(e)) box[k] = ['h1', 'summary', 'tj', 'byline'].includes(k) ? textBox(e) : e.getBoundingClientRect()
        }
        const keys = Object.keys(box); const hits = []
        for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
          const a = box[keys[i]], c = box[keys[j]]
          if (Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 0 && Math.min(a.right, c.right) - Math.max(a.left, c.left) > 0) hits.push(`${keys[i]}/${keys[j]}`)
        }
        return { hits, talk: document.querySelector('.fs-btn-talk').getBoundingClientRect().bottom, byline: box.byline.bottom, links: document.querySelector('.fs-links').getBoundingClientRect().bottom, scrollW: document.documentElement.scrollWidth }
      })
      assert.deepEqual(r.hits, [], `${width}x${height}: overlapping blocks`)
      assert.ok(r.talk <= height, `${width}x${height}: Talk to TJ below the fold`)
      assert.ok(r.scrollW <= width, `${width}x${height}: page scrolls sideways`)
      // the byline is allowed below the fold only on the two small phones (plan, T9)
      if (height >= 768 || width >= 390) {
        assert.ok(r.byline <= height, `${width}x${height}: byline below the fold`)
        assert.ok(r.links <= height, `${width}x${height}: contact links below the fold`) // a recruiter reaches him without scrolling
      }
    } finally { await ctx.close() }
  }
})

test('first-screen text keeps AA contrast wherever the beam is, in both colour schemes', async () => {
  const lum = (r, g, b) => [r, g, b].map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0)
  const failures = []
  for (const scheme of ['light', 'dark']) {
    for (const viewport of [DESKTOP, PHONE]) {
      const ctx = await browser.newContext({ viewport, colorScheme: scheme, reducedMotion: 'reduce' })
      const page = await ctx.newPage()
      try {
        await page.goto(BASE + '/'); await page.waitForLoadState('networkidle'); await page.evaluate(() => document.fonts.ready)
        await page.addStyleTag({ content: '.fs-beam::before { animation: none !important; transform: rotate(var(--beam-angle, -33deg)) !important; }' })
        const runs = await page.evaluate(() => {
          const out = []; const walker = document.createTreeWalker(document.querySelector('.fs'), NodeFilter.SHOW_TEXT)
          for (let n; (n = walker.nextNode());) {
            if (!n.textContent.trim()) continue
            const el = n.parentElement; const cs = getComputedStyle(el)
            if (cs.display === 'none' || el.closest('[aria-hidden="true"]')) continue
            const g = document.createRange(); g.selectNodeContents(n)
            const rects = [...g.getClientRects()].filter((b) => b.width > 2 && b.height > 2 && b.bottom <= innerHeight).map((b) => [b.left, b.top, b.width, b.height])
            if (!rects.length) continue
            const fs = parseFloat(cs.fontSize); const fw = +cs.fontWeight
            out.push({ text: n.textContent.trim().slice(0, 40), fg: cs.color.match(/[\d.]+/g).slice(0, 3).map(Number), need: fs >= 24 || (fs >= 18.66 && fw >= 700) ? 3 : 4.5, rects })
          }
          return out
        })
        await page.addStyleTag({ content: '.fs *, .fs *::placeholder { color: transparent !important; -webkit-text-fill-color: transparent !important; transition: none !important; }' })
        for (let angle = -120; angle < 240; angle += 30) {
          await page.evaluate((a) => document.querySelector('.fs-beam').style.setProperty('--beam-angle', a + 'deg'), angle)
          const b64 = (await page.screenshot()).toString('base64')
          const worst = await page.evaluate(async ([b64, runs]) => {
            const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode()
            const c = new OffscreenCanvas(img.width, img.height); const x = c.getContext('2d'); x.drawImage(img, 0, 0)
            const d = x.getImageData(0, 0, img.width, img.height).data; const W = img.width
            return runs.map((run) => { const pts = []
              for (const [l, t, w, h] of run.rects) for (let y = Math.ceil(t); y < t + h - 1; y += 2) for (let xx = Math.ceil(l); xx < l + w - 1; xx += 2) { const o = (y * W + xx) * 4; pts.push([d[o], d[o + 1], d[o + 2]]) }
              return pts })
          }, [b64, runs])
          runs.forEach((run, i) => {
            const lf = lum(...run.fg)
            for (const p of worst[i]) { const lb = lum(...p); const r = (Math.max(lf, lb) + 0.05) / (Math.min(lf, lb) + 0.05)
              if (r < run.need) { failures.push(`${scheme} ${viewport.width} beam ${angle}°: "${run.text}" ${r.toFixed(2)} < ${run.need}`); break } }
          })
        }
      } finally { await ctx.close() }
    }
  }
  assert.deepEqual([...new Set(failures)], [])
})

test('photo slot: nothing renders without a photo, and a photo fits the byline at both widths (T8)', async () => {
  for (const viewport of [DESKTOP, PHONE]) {
    const { ctx, page } = await open('/', { viewport })
    try {
      // PROFILE.photo is null until Taher adds one: no image, and the byline text starts at the page margin
      assert.equal(await page.locator('img.fs-portrait, img.hs-portrait').count(), 0, 'a photo rendered with no photo set')
      const margin = await page.evaluate(() => document.querySelector('.fs-wordmark').getBoundingClientRect().left)
      const textLeft = await page.evaluate(() => document.querySelector('.fs-byline > div').getBoundingClientRect().left)
      assert.ok(Math.abs(textLeft - margin) < 1, `byline indented by ${textLeft - margin}px with no photo`)
      // with a photo (set here the way the component renders it), the text moves over and nothing leaves the margin
      await page.evaluate(() => {
        const img = Object.assign(document.createElement('img'), { className: 'fs-portrait', width: 128, height: 128, alt: '',
          src: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#888"/></svg>') })
        document.querySelector('.fs-byline').prepend(img)
      })
      const r = await page.evaluate(() => {
        const by = document.querySelector('.fs-byline').getBoundingClientRect()
        const kids = [...document.querySelectorAll('.fs-byline > div, .fs-byline a, .fs-byline button')].map((e) => e.getBoundingClientRect())
        return { textLeft: document.querySelector('.fs-byline > div').getBoundingClientRect().left, over: kids.filter((k) => k.right > by.right + 0.5).length, scrollW: document.documentElement.scrollWidth }
      })
      assert.ok(r.textLeft > margin + 40, 'byline text did not make room for the photo')
      assert.equal(r.over, 0, 'byline content past the margin with a photo')
      assert.ok(r.scrollW <= viewport.width, 'page scrolls sideways with a photo')
    } finally { await ctx.close() }
  }
})

test('an "Ask TJ" line in the daylight sections hands TJ its question once', async () => {
  const { ctx, page, asked, answered } = await handoff()
  try {
    await page.evaluate(() => document.getElementById('experience').scrollIntoView())
    await page.getByRole('button', { name: 'Ask TJ how the pentesting agent decides which model to trust' }).click()
    await answered(1)
    await page.waitForTimeout(300)
    assert.deepEqual(asked, ["How does Taher's pentesting agent decide which model to use for each scan?"])
  } finally { await ctx.close() }
})

test("case study: the band's Ask TJ line hands its question once, and the contents sidebar waits until past the band", async () => {
  const { ctx, page } = await open('/building-this-site', { viewport: { width: 1440, height: 900 } })
  try {
    const asked = []
    await page.route('**/api/chat', (route) => {
      asked.push(JSON.parse(route.request().postData() ?? '{}').messages.at(-1).content)
      return route.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream' }, body: 'data: {"text":"Answer 1."}\n\ndata: [DONE]\n\n' })
    })
    const sidebar = page.locator('nav[aria-label="Table of contents"]').first()
    assert.equal(await sidebar.evaluate((n) => n.closest('[inert]') !== null), true, 'sidebar usable over the night band')
    await page.getByRole('button', { name: /Ask TJ how this site was built/ }).click()
    await page.locator('[role="dialog"]', { hasText: 'Answer 1.' }).waitFor()
    await page.waitForTimeout(300)
    assert.deepEqual(asked, ['How was this site built?'])
    await page.locator('button[aria-label="Close chat with TJ"]').click()
    await page.evaluate(() => document.getElementById('rag').scrollIntoView())
    await page.waitForFunction(() => !document.querySelector('nav[aria-label="Table of contents"]')?.closest('[inert]'))
  } finally { await ctx.close() }
})
