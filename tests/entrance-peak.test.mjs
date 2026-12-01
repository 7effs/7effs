// Additive test for Stage 2 Phase 4: the peak of the opening (6.52 s to about 8.1 s) is an eclipse, built as an override block.
// It pins what keeps that safe: the window and start time are the old ones, nothing but transform and opacity moves, no words were added,
// the JAYE lock-in is untouched, and the Void's pinned block is still there to keep its own tests honest.
import test from 'node:test'
import assert from 'node:assert/strict'
import { blocks, cssBalance, loadPage } from './_helpers/page.mjs'

const page = loadPage()
const all = blocks(page)
const style = all.find((b) => b.key === 'style:jaye-entrance-peak-eclipse-v1')
const mainAt = page.indexOf('<main')
const css = (style?.body ?? '').replace(/\/\*[\s\S]*?\*\//g, '')
const rules = (src) => [...src.matchAll(/([^{}@][^{}]*)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }))

test('the eclipse block exists once, ahead of <main>, balanced, and the Void block it overrides is still pinned and present', () => {
  assert.ok(style)
  assert.equal(all.filter((b) => b.key === style.key).length, 1)
  assert.ok(style.index < mainAt)
  assert.equal(cssBalance(style.body).balanced, true)
  assert.ok(all.find((b) => b.key === 'style:jaye-intro-void-v10'), 'the old Void block is kept; this block overrides it')
})

test('every rule is scoped to the opening and to the Void\'s own elements, and the new custom properties are --motion-* only', () => {
  for (const r of rules(css)) {
    if (/^\d|^from|^to|^0%/.test(r.sel)) continue
    for (const sel of r.sel.split(',')) assert.match(sel.trim(), /^html #jaye-intro-v1(?:\.jaye-intro-play)? \.jaye-(?:v10-void|void-(?:cut|face--(?:soffit|west|east|west-return|east-return|sill)))(?:::before|::after)?$/, sel)
  }
  const props = rules(css).flatMap((r) => [...r.body.matchAll(/(?:^|;)\s*(--[\w-]+)\s*:/g)].map((m) => m[1]))
  assert.ok(props.length > 0)
  for (const p of props) assert.match(p, /^--motion-/, p)
})

test('timing: the same 6.52 s start and 2.36 s window as the Void it replaces; the JAYE lock-in is not touched', () => {
  const anims = [...css.matchAll(/animation:(jayeEntPeak\w+) ([\d.]+s) linear ([\d.]+s) both/g)]
  assert.equal(anims.length, 6, 'stage, corona, disc, seed, flare and streak')
  for (const [, , dur, delay] of anims) { assert.equal(dur, '2.36s'); assert.equal(delay, '6.52s') }
  assert.doesNotMatch(css, /v5-wordmark|v9-at|jayeV9|final-stage/)
  for (const [n, at] of [[1, '7.98'], [2, '8.12'], [3, '8.26'], [4, '8.40']]) {
    assert.ok(page.includes(`.jaye-v5-wordmark>span:nth-child(${n}){--v9-at:${at}s;animation:jayeV9Lock .52s linear var(--v9-at) both;}`), `lock-in ${n} unchanged`)
  }
})

test('only transform and opacity are animated, and nothing here uses a filter, blur, blend mode or shadow', () => {
  const frames = [...css.matchAll(/@keyframes (jayeEntPeak\w+)\{([\s\S]*?)\}\}/g)]
  assert.equal(frames.length, 6)
  for (const [, name, body] of frames) {
    const props = [...body.matchAll(/([a-z-]+):/g)].map((m) => m[1]).filter((p) => p !== 'animation-timing-function')
    for (const p of props) assert.ok(['transform', 'opacity'].includes(p), `${name} animates ${p}`)
  }
  assert.doesNotMatch(css, /filter|backdrop|mix-blend|box-shadow|url\(|@import|https?:/)
})

test('no words were added: the Void markup is the same seven empty spans, and the stylesheet sets no text', () => {
  const wrapper = page.match(/<div class="jaye-v10-void" aria-hidden="true">([\s\S]*?)<\/div>/)?.[1] ?? ''
  assert.equal((wrapper.match(/<span class="jaye-void-(?:cut|face jaye-void-face--[\w-]+)"><\/span>/g) ?? []).length, 7)
  assert.equal(wrapper.replace(/<[^>]+>/g, '').trim(), '')
  for (const m of css.matchAll(/content:([^;}]*)/g)) assert.equal(m[1].trim(), '""')
})

test('the three spare planes are hidden, and the corona, disc, seed and flare are the four elements that move', () => {
  assert.match(css, /\.jaye-void-face--west-return,html #jaye-intro-v1 \.jaye-void-face--east-return,html #jaye-intro-v1 \.jaye-void-face--sill\{display:none\}/)
  for (const sel of ['.jaye-void-face--soffit', '.jaye-void-cut', '.jaye-void-face--west', '.jaye-void-face--east', '.jaye-void-face--east::after']) {
    assert.ok(css.includes(`html #jaye-intro-v1.jaye-intro-play ${sel}{animation:jayeEntPeak`), sel)
  }
})

test('the disc becomes the black the name locks onto: it is the intro\'s own #050505 and it ends fully scaled', () => {
  assert.match(css, /\.jaye-void-cut\{[^}]*background:#050505/)
  assert.match(page, /#jaye-intro-v1\{[^}]*background:#050505/)
  const disc = css.match(/@keyframes jayeEntPeakDisc\{([\s\S]*?)\}\}/)[1]
  assert.match(disc, /72%,100%\{opacity:1;transform:translate3d\(-50%,-50%,0\) scale\(9\)/)
  const stage = css.match(/@keyframes jayeEntPeakStage\{([\s\S]*?)\}\}/)[1]
  assert.match(stage, /73%,100%\{opacity:0$/)
})
