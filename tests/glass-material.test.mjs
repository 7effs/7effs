// Additive test for Stage 2 Phase 2: optical glass on the two music surfaces (the top-right music control and the two Glimpse song cards).
// It pins what keeps the work safe: the baseline material stands alone, refraction is an opt-in enhancement that fails closed, nothing outside
// the two surfaces is styled, the declarations survive the CSS minifier's ordering trap, and the page structure the rules rely on exists.
import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { blocks, cssBalance, loadPage } from './_helpers/page.mjs'

const page = loadPage()
const all = blocks(page)
const style = all.find((b) => b.key === 'style:jaye-glass-material-v1')
const script = all.find((b) => b.key === 'script:jaye-glass-detect-v1')
const mainAt = page.indexOf('<main')

// split a stylesheet into [selector, body] rules, descending into @media/@supports so nested rules are seen too
function rules(css) {
  const out = []
  const walk = (src, ctx) => {
    let i = 0
    while (i < src.length) {
      const open = src.indexOf('{', i)
      if (open < 0) break
      const head = src.slice(i, open).replace(/\/\*[\s\S]*?\*\//g, '').trim()
      let depth = 1, j = open + 1
      while (j < src.length && depth) { if (src[j] === '{') depth++; else if (src[j] === '}') depth--; j++ }
      const body = src.slice(open + 1, j - 1)
      if (head.startsWith('@media') || head.startsWith('@supports')) walk(body, [...ctx, head])
      else out.push({ sel: head, body, ctx })
      i = j
    }
  }
  walk(css, [])
  return out
}

test('the glass block and its detection script exist once, ahead of <main>, with balanced brackets', () => {
  assert.ok(style, 'style#jaye-glass-material-v1 is present')
  assert.ok(script, 'script#jaye-glass-detect-v1 is present')
  assert.equal(all.filter((b) => b.key === style.key).length, 1)
  assert.ok(style.index < mainAt && script.index < mainAt, 'new page CSS sits ahead of <main> (tests/style-order.test.mjs)')
  assert.equal(cssBalance(style.body).balanced, true)
})

test('tokens are new --glass-* names only; no Baew-read token and no --font-* token is declared here', () => {
  const declared = [...style.body.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1])
  assert.ok(declared.length > 0)
  for (const name of declared) assert.match(name, /^--glass-/, `${name} must be a --glass-* token`)
  for (const t of ['--glass-tint', '--glass-tint-deep', '--glass-sheen', '--glass-rim', '--glass-rim-faint', '--glass-blur', '--glass-saturate', '--glass-refract-blur']) {
    assert.ok(declared.includes(t), `${t} is defined`)
  }
})

test('only the two music surfaces are styled: no Baew, Demi, Cat AI, Archive, Story 002, owner or access selector appears', () => {
  const selectors = rules(style.body).flatMap((r) => r.sel.split(','))
  const allowed = /^(:root|html|html\[data-glass="refract"\]|\.sound-control|html \.sound-control|html\[data-glass="refract"\] \.sound-control|\.sound-control::before|\.sound-control \.sound-label|(html|html\[data-glass="refract"\]) #glimpse\.glimpse-section \.glimpse-tracks button\.glimpse-track(:hover|:focus-visible|\.is-active|::before)?)$/
  for (const raw of selectors) {
    const sel = raw.trim()
    assert.match(sel, allowed, `unexpected selector in the glass block: ${sel}`)
  }
  assert.doesNotMatch(style.body.replace(/\/\*[\s\S]*?\*\//g, ''), /strobi|baew|demi|story002|archive|node-ai|cat-chat|owner|access|jr-menu|parent-/i)
})

test('baseline "B" stands alone: every rule that reaches the refraction filters needs html[data-glass="refract"]', () => {
  const refracting = rules(style.body).filter((r) => /url\(#jaye-glass-refract/.test(r.body))
  assert.ok(refracting.length >= 3, 'sound control, compact card and wide card refraction rules exist')
  for (const r of refracting) assert.ok(r.sel.startsWith('html[data-glass="refract"]'), `refraction rule must be opt-in: ${r.sel}`)
  const base = rules(style.body).filter((r) => r.ctx.length === 0 && !r.sel.startsWith('html[data-glass'))
  const withBlur = (sel) => base.some((r) => r.sel === sel && /backdrop-filter:blur\(var\(--glass-blur\)\) saturate\(var\(--glass-saturate\)\)/.test(r.body))
  assert.ok(withBlur('.sound-control'), 'music control has a baseline blur without refraction')
  assert.ok(withBlur('html #glimpse.glimpse-section .glimpse-tracks button.glimpse-track'), 'Glimpse cards have a baseline blur without refraction')
})

test('every backdrop-filter is written -webkit- first, so the build minifier cannot drop the unprefixed one', () => {
  const decls = [...style.body.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]).filter((d) => /backdrop-filter\s*:/.test(d))
  assert.ok(decls.length >= 6)
  for (const d of decls) {
    const parts = d.split(';').map((s) => s.trim()).filter(Boolean)
    parts.forEach((p, i) => {
      if (/^backdrop-filter\s*:/.test(p)) {
        const prev = parts[i - 1] || ''
        assert.match(prev, /^-webkit-backdrop-filter\s*:/, `unprefixed backdrop-filter must follow its -webkit- twin: ${p}`)
        assert.equal(prev.replace('-webkit-', ''), p, 'the twins carry the same value')
      }
    })
  }
})

test('fallbacks exist: no-backdrop-filter support, more contrast / reduced transparency, forced colours', () => {
  assert.match(style.body, /@supports not \(\(backdrop-filter:blur\(1px\)\) or \(-webkit-backdrop-filter:blur\(1px\)\)\)/)
  assert.match(style.body, /@media \(prefers-contrast:more\),\(prefers-reduced-transparency:reduce\)/)
  assert.match(style.body, /@media \(forced-colors:active\)/)
})

test('the refraction filters named by the CSS exist once each in a hidden, aria-hidden SVG', () => {
  const ids = new Set([...style.body.matchAll(/url\(#(jaye-glass-refract[\w-]*)\)/g)].map((m) => m[1]))
  assert.deepEqual([...ids].sort(), ['jaye-glass-refract-card', 'jaye-glass-refract-card-wide', 'jaye-glass-refract-sound'])
  for (const id of ids) assert.equal(page.split(`<filter id="${id}"`).length - 1, 1, `${id} defined once`)
  const svg = page.match(/<svg aria-hidden="true" focusable="false" width="0" height="0"[^>]*>(?:(?!<\/svg>)[\s\S])*jaye-glass-refract-sound[\s\S]*?<\/svg>/)
  assert.ok(svg, 'filters live in one hidden svg')
  for (const id of ids) assert.ok(svg[0].includes(`id="${id}"`), `${id} is inside that svg`)
  assert.ok(page.indexOf(svg[0]) < mainAt, 'the svg precedes the control that uses it')
})

test('the music control is exposed as a named group (aria-label needs a role) and keeps its label, button and ids', () => {
  assert.match(page, /<div aria-label="Music player" class="sound-control" role="group">/)
  assert.match(page, /<span class="sound-label" id="soundLabel">MUSIC OFF<\/span>/)
  assert.match(page, /<button aria-label="Play background music" aria-pressed="false" class="sound-button" id="soundButton" type="button">/)
})

// ---- the detection script, executed against mocked browsers ------------------------------------------------------------------------
function detect({ brands, supports = true, calm = false, throws = false }) {
  const attrs = {}
  const env = {
    navigator: brands === undefined ? {} : { userAgentData: { brands } },
    window: {},
    document: { documentElement: { setAttribute: (k, v) => { attrs[k] = v } } },
    matchMedia: () => { if (throws) throw new Error('boom'); return { matches: calm } },
  }
  env.window.CSS = { supports: () => supports }
  env.CSS = env.window.CSS
  vm.runInNewContext(script.body, env)
  return attrs
}
const chromium = [{ brand: 'Not.A/Brand', version: '8' }, { brand: 'Chromium', version: '120' }]

test('detection turns refraction on only for supported Chromium with no preference against it', () => {
  assert.deepEqual(detect({ brands: chromium }), { 'data-glass': 'refract' })
})

test('detection fails closed: Safari/Firefox/iOS, unsupported url() backdrop, user preferences, and any thrown error keep the baseline', () => {
  assert.deepEqual(detect({ brands: undefined }), {}, 'no userAgentData (Safari, Firefox, WebKit on iOS)')
  assert.deepEqual(detect({ brands: [{ brand: 'Safari', version: '17' }] }), {}, 'a non-Chromium brand list')
  assert.deepEqual(detect({ brands: chromium, supports: false }), {}, 'url() in backdrop-filter not supported')
  assert.deepEqual(detect({ brands: chromium, calm: true }), {}, 'reduced transparency, more contrast or forced colours')
  assert.deepEqual(detect({ brands: chromium, throws: true }), {}, 'an error never enables it')
})

test('the Glimpse layer is not edited: the glass sits in its own block and the cards keep their markup', () => {
  assert.equal((page.match(/<button aria-label="Play [^"]+" class="glimpse-track"/g) || []).length, 2)
  assert.match(style.body, /animation:none!important/, 'the inert background-position animation is stopped only on the two cards')
  const animRule = rules(style.body).filter((r) => /animation\s*:/.test(r.body))
  assert.equal(animRule.length, 1)
  assert.ok(animRule[0].sel.includes('button.glimpse-track'))
})

test('keyboard focus on the two Glimpse cards gets a visible ring (their transparent outline hid it)', () => {
  const ring = rules(style.body).find((r) => r.sel === 'html #glimpse.glimpse-section .glimpse-tracks button.glimpse-track:focus-visible')
  assert.ok(ring, 'a :focus-visible rule exists for the cards')
  assert.match(ring.body, /outline:2px solid rgba\(224,227,232,\.9\)!important/)
  assert.match(ring.body, /outline-offset:3px!important/)
})
