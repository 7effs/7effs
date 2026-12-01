// Additive test for the Stage 2 polish block: closing JAYE scene removed, Experimental World frame, Glimpse glass v2, footer link, pill switch.
// It pins what keeps that safe: one balanced block ahead of <main>, pinned markup/scripts of the switch untouched, the Instagram nav gone,
// the footer a real, safe, 44px link, and the entrance trim only ever acting through the intro's own skip control.
import test from 'node:test'
import assert from 'node:assert/strict'
import { blocks, cssBalance, loadPage } from './_helpers/page.mjs'

const page = loadPage()
const all = blocks(page)
const style = all.find((b) => b.key === 'style:jaye-stage2-polish-v1')
const script = all.find((b) => b.key === 'script:jaye-entrance-trim-v1')
const mainAt = page.indexOf('<main')
const css = (style?.body ?? '').replace(/\/\*[\s\S]*?\*\//g, '')

test('the polish style and the trim script exist once, ahead of <main>, and the CSS is balanced', () => {
  assert.ok(style && script)
  assert.equal(all.filter((b) => b.key === style.key).length, 1)
  assert.equal(all.filter((b) => b.key === script.key).length, 1)
  assert.ok(style.index < mainAt && script.index < mainAt)
  assert.equal(cssBalance(style.body).balanced, true)
})

test('only --glass-* and --motion-* custom properties are introduced', () => {
  const props = [...css.matchAll(/(?:^|[;{])\s*(--[\w-]+)\s*:/g)].map((m) => m[1])
  assert.ok(props.length > 0)
  for (const p of props) assert.match(p, /^--(?:glass|motion)-/, p)
})

test('entrance: the closing JAYE scene is hidden, the lock-in CSS is not edited, and the eclipse block is unchanged in role', () => {
  assert.match(css, /#jaye-intro-v1 \.jaye-v5-final-stage[^{]*\{display:none!important\}/)
  assert.ok(page.includes('.jaye-v5-wordmark>span:nth-child(1){--v9-at:7.98s;animation:jayeV9Lock .52s linear var(--v9-at) both;}'))
  assert.ok(all.find((b) => b.key === 'style:jaye-entrance-peak-eclipse-v1'))
})

test('entrance trim: ends the intro through its own skip button after the eclipse, never under reduced motion, errors swallowed', () => {
  const js = script.body
  assert.match(js, /\.jaye-intro-skip/)
  assert.match(js, /skip\.click\(\)/)
  assert.match(js, /,8300\)/)
  assert.match(js, /prefers-reduced-motion: reduce/)
  assert.match(js, /catch\(e\)\{\}/)
  assert.doesNotMatch(js, /classList\.(?:add|remove)|\.remove\(\)|innerHTML|sessionStorage|\.hidden\s*=/, 'it only clicks skip; the pinned controller does the closing')
})

test('Instagram: the old contact nav is gone and the credit is a safe link with an accessible name that contains its visible text', () => {
  assert.doesNotMatch(page, /class="glimpse-contact"/)
  assert.doesNotMatch(page, /aria-label="Open Instagram profile"/)
  const m = /<footer>\s*<a ([^>]*)>([^<]*)<\/a>\s*<\/footer>/.exec(page)
  assert.ok(m, 'footer holds one link')
  assert.match(m[1], /href="https:\/\/www\.instagram\.com\/cvechz"/)
  assert.match(m[1], /target="_blank"/)
  assert.match(m[1], /rel="noopener noreferrer"/)
  const name = /aria-label="([^"]+)"/.exec(m[1])[1]
  assert.ok(name.includes(m[2]))
  assert.match(css, /main>footer>a\{[^}]*min-height:44px/)
  assert.match(css, /main>footer>a:focus-visible\{[^}]*outline:2px/)
})

test('background switch: markup, ids, aria and its pinned script are as before; only CSS changed', () => {
  assert.ok(page.includes('<button id="jaye-background-switch" type="button" aria-pressed="false" aria-label="Switch global background to video">Switch background</button>'))
  assert.equal(all.filter((b) => b.body.includes('jaye-background-switch') && b.tag === 'script').length >= 1, true)
  assert.match(css, /html #jaye-background-switch\{[^}]*border-radius:999px/)
  assert.match(css, /html #jaye-background-switch\{[^}]*font-size:0/)
})

test('background switch: three modes get a label, the video mode moves the thumb, focus ring, reduced motion and forced colors are handled', () => {
  assert.match(css, /#jaye-background-switch::after\{content:"SATURN"/)
  assert.match(css, /jaye-image-background-active #jaye-background-switch::after\{content:"IMAGE"\}/)
  assert.match(css, /jaye-video-background-active #jaye-background-switch::after\{content:"Switch"/)
  assert.match(css, /jaye-video-background-active #jaye-background-switch::before\{[^}]*transform:translateX\(/)
  assert.match(css, /#jaye-background-switch:focus-visible\{outline:2px/)
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{html #jaye-background-switch/)
  assert.match(css, /@media\(forced-colors:active\)/)
})

test('every backdrop-filter is written -webkit- first, so the minifier keeps both', () => {
  // Each unprefixed declaration must directly follow its -webkit- twin.
  for (const m of css.matchAll(/(?<![\w-])backdrop-filter:[^;}]*/g)) {
    assert.match(css.slice(Math.max(0, m.index - 120), m.index), /-webkit-backdrop-filter:[^;]*;$/, m[0])
  }
})
