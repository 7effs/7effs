// Additive test for Stage 2 Phase 3: two small accessibility fixes on the homepage.
//  1. The music button keeps one stable accessible name; aria-pressed alone carries on/off.
//  2. The two labelled hero containers get a role, because aria-label on a role-less div is ignored by assistive tech.
import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { blocks, loadPage } from './_helpers/page.mjs'

const page = loadPage()
const all = blocks(page)
const script = all.find((b) => b.key === 'script:jaye-sound-a11y-v1')
const mainAt = page.indexOf('<main')

test('the sound a11y script exists once, ahead of <main>, and is the only block this phase adds', () => {
  assert.ok(script, 'script#jaye-sound-a11y-v1 is present')
  assert.equal(all.filter((b) => b.key === script.key).length, 1)
  assert.ok(script.index < mainAt)
  assert.ok(script.index > all.find((b) => b.key === 'script:jaye-glass-detect-v1').index, 'it follows the control it adjusts')
})

// ---- run the script against a mocked button -------------------------------------------------------------------------------------------
function harness({ withObserver = true, withButton = true, initial = 'Play background music' } = {}) {
  const attrs = { 'aria-label': initial, 'aria-pressed': 'false' }
  let observer = null
  const button = {
    getAttribute: (k) => (k in attrs ? attrs[k] : null),
    setAttribute: (k, v) => { const changed = attrs[k] !== v; attrs[k] = v; if (changed && observer && k === 'aria-label') observer.cb() },
  }
  const env = { document: { getElementById: (id) => (id === 'soundButton' && withButton ? button : null) } }
  if (withObserver) env.MutationObserver = class { constructor(cb) { this.cb = cb; observer = this } observe(el, opts) { this.opts = opts; observer.target = el } }
  vm.runInNewContext(script.body, env)
  return { button, attrs, observer }
}

test('the Play / Pause names are folded into one stable name, and aria-pressed is left to the page script', () => {
  const h = harness()
  assert.equal(h.attrs['aria-label'], 'Background music', 'the initial Play name is folded at once')
  h.button.setAttribute('aria-pressed', 'true'); h.button.setAttribute('aria-label', 'Pause background music')
  assert.equal(h.attrs['aria-label'], 'Background music')
  assert.equal(h.attrs['aria-pressed'], 'true', 'the state still travels in aria-pressed')
  h.button.setAttribute('aria-pressed', 'false'); h.button.setAttribute('aria-label', 'Play background music')
  assert.equal(h.attrs['aria-label'], 'Background music')
  assert.equal(h.attrs['aria-pressed'], 'false')
})

test('error and unavailable messages pass through untouched, and the observer watches only aria-label', () => {
  const h = harness()
  for (const msg of ['Music file could not be played', 'Background music unavailable. Include Music.mp3 beside index.html.']) {
    h.button.setAttribute('aria-label', msg)
    assert.equal(h.attrs['aria-label'], msg)
  }
  assert.equal(JSON.stringify(h.observer.opts), JSON.stringify({ attributes: true, attributeFilter: ['aria-label'] }))
})

test('it never throws and changes nothing when the button or MutationObserver is missing', () => {
  assert.doesNotThrow(() => harness({ withButton: false }))
  const h = harness({ withObserver: false })
  assert.equal(h.attrs['aria-label'], 'Play background music')
})

test('the stable name still contains the visible word "music" (WCAG 2.5.3 label in name)', () => {
  assert.match(script.body, /'Background music'\)/)
  assert.match(page, /<span class="sound-label" id="soundLabel">MUSIC OFF<\/span>/)
})

test('the two homepage hero containers are exposed as named groups; nothing else about them changed', () => {
  assert.match(page, /<div aria-label="JAYE signature" class="hero-signature" role="group">/)
  assert.match(page, /<div aria-label="Explore the archive" class="hero-entry-grid" role="group">/)
  assert.equal((page.match(/class="hero-signature"/g) || []).length, 1)
  assert.equal((page.match(/class="hero-entry-grid"/g) || []).length, 1)
})

test('Tier 0 containers are not touched: Archive interfaces, Cat AI prompts and the exit portal keep their markup', () => {
  assert.match(page, /<div aria-label="Int\.1, Sections 02 through 05" class="archive-interface archive-interface--one" id="archive-interface-one">/)
  assert.match(page, /<div aria-label="Suggested prompts" class="node-ai-prompts">/)
  assert.match(page, /<div aria-label="Return to the beginning of the archive" class="exit-portal" id="exitPortal" role="button" tabindex="0">/)
})
