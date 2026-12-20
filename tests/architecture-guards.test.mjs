// Architecture guards for the Stage 2 work. Additive: nothing here replaces or relaxes an existing test.
//
// They pin what the plan promises not to disturb, as the page stands at main = 1d101b0:
//   - every <style> block closes all of its brackets (one known, owner-approved exception) and that exception stays where it is,
//   - no existing <style> / <script> block is removed, reordered or edited (one block may change: the two textures of Phase 1),
//   - the four Baew-read tokens and the existing --font-* tokens keep every declaration, and no new file redeclares them,
//   - the Baew widget link and script keep their place, and the Baew sources are untouched,
//   - a stylesheet loaded from a file follows the placement rule (checked on the real page and on synthetic pages).
// A failure message says what moved. Changing a pin is an owner decision and has to be said out loud in the report.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { blocks, cssBalance, linkViolations, loadPage, readPage, root, sha12, sha256, tokenDeclarations, treeDigest } from './_helpers/page.mjs'

const html = readPage()
const page = loadPage()
const all = blocks(page)
const styles = all.filter((b) => b.tag === 'style')
const byKey = new Map(all.map((b) => [b.key, b]))

// style:jaye-reflective-obsidian re-pinned to the owner's own edit in ee03578 ("Remove the JAYE top brand strip").
// style:jaye-reflective-obsidian re-pinned again (owner request, dead-code cleanup): the base rules for the removed top-left Instagram button (main>nav.glimpse-contact, .contact-icon, .contact-arrow, and the phone-size override) were deleted. Nothing else in the block changed.
// Re-pinned with the owner's approval (dead-CSS cleanup): the earlier copies of duplicated @keyframes and the nine unused ones were removed from the blocks listed below,
// and the two scripts that shared an id with a style block were renamed (their bodies are byte-identical). Effective animations were compared before and after in a browser.
// ---- pins (generated from the untouched page; do not edit by hand) --------------------------------------------------------------
// [key, first 12 hex of sha256(body)]. Key = tag:id, or tag:#hash for the six unnamed scripts, or script-src:<href>.
const BLOCKS = [
  ['style:jaye-reflective-obsidian', 'fa001009a928'],
  ['style:jaye-premium-craft-pass', '3d88b6490bab'],
  ['style:jaye-premium-atmospheric-materials', 'a09d230b54bc'],
  ['style:jaye-cinematic-art-direction-v1', 'f38f1e75e84c'],
  ['style:jaye-aurora-worlds-pass', 'ccb37728ae10'],
  ['style:jaye-archive-index-removal', '089cc27e4e83'],
  ['style:experimental-worlds-compact-editorial-redesign', 'd2365b37fdf2'],
  ['style:glimpse-distinct-listening-room', '4b03728f46c9'],
  ['style:glimpse-compact-midnight-overrides', 'd9f0c989e74c'],
  ['style:glimpse-obsidian-premium-v2', '6e98510f46ee'],
  ['style:glimpse-refined-compact-premium', '690176f80975'],
  ['style:glimpse-narrower-taller-plain', 'cd52718a6cef'],
  ['style:glimpse-simple-premium-final', '6b1c38ca444e'],
  ['style:demi-devi-global-flight-v2', 'e299fa0bf00a'],
  ['style:jaye-two-interface-premium-finish-v11', '84630a9ef36d'],
  ['style:demi-frame-twinkle-peak-v1', '8834c3f6bf67'],
  ['style:demi-frame-cinematic-energy-v2', '93727b5e0aa3'],
  ['style:story002-styles', '82e19da31075'],
  ['style:demi-inner-access-styles', 'c2dc2e77fdbb'],
  ['style:jaye-intro-homepage-handoff-v2', 'a9614a499c60'],
  ['style:jaye-intro-cinematic-v1', '90707aa95611'],
  ['style:jaye-intro-precision-v3', '56e3b470f38e'],
  ['style:jaye-welcome-choreography-only-v2', '05efffa2d528'],
  ['style:jaye-intro-cinematic-peak-v5', '5dc5225c9e5f'],
  ['style:jaye-intro-cinematic-peak-v6', '7b9500d0152d'],
  ['style:jaye-intro-hi-v8', '889e031eeced'],
  ['style:jaye-intro-void-v10', 'c25916f38b70'],
  ['style:jaye-intro-title-pieces-v9', '42b9da7ef0ad'],
  ['style:jaye-tornado-background-styles', '2c032acd3fae'],
  ['style:jaye-transparent-section-surfaces-saturn-pass', 'f85c7b4f9671'],
  ['style:jaye-spacehole-glimpse-demi-final-v2', '333a2fb1b3b6'],
  ['style:jaye-starburst-graph-replacement', '8448813a0252'],
  ['style:jaye-global-background-video-toggle-styles', '79ec7768526e'],
  ['script-src:/strobi-widget.js', ''],
  ['style:glimpse-remove-vinyl-mark', '59016089c94c'],
  ['script:jaye-background-choice-runtime', '1ed6f17b0efd'],
  ['style:jaye-intro-peak-light-v7', 'bdd11655c18e'],
  ['script:jaye-intro-controller-v2', 'cfddc32f96ff'],
  ['script:jaye-intro-peak-light-script-v7', '2bbb28a71c86'],
  ['style:jaye-state-presentation-art-direction', '8bfbbd813f6e'],
  ['style:experimental-worlds-top-spacing-emblem-fix', '275313bbd4d9'],
  ['style:experimental-worlds-prismatic-emblem-v2', 'c24a722cad00'],
  ['style:experimental-worlds-active-silver-emblem', '36ce4d6ffc7f'],
  ['style:glimpse-final-consolidated', '9a8ac1497b24'],
  ['style:jaye-editorial-tighten-v2', '31d587d293a0'],
  ['style:jaye-isolated-memory-portal', '62321608bc01'],
  ['style:demi-devi-butterfly-contained-motion', '0610b098f7e1'],
  ['style:demi-devi-true-viewport-overlay', '0bceaaa00ad5'],
  ['style:demi-devi-navy-slower-larger', 'b8117c3852bb'],
  ['style:demi-devi-actual-navy-wing-colours', '633586b67594'],
  ['style:demi-devi-true-navy-blue-paint', '6e7563de6dde'],
  ['style:experimental-worlds-reflective-glass-compact-v3', '1dc781be2ec2'],
  ['style:jaye-premium-structural-correction-v5', 'cce290d3b81b'],
  ['style:experimental-worlds-glimpse-compact-polish-v12', '5d0cb79db022'],
  ['style:glimpse-true-obsidian-color-only-v14', 'b6a642653f7a'],
  ['style:glimpse-compact-gem-obsidian-v15', 'e8fc985e34ca'],
  ['style:glimpse-vertical-length-only-v16', '63b46d948fd5'],
  ['style:jaye-glimpse-extra-compact-v17', '0c5c12847ad5'],
  ['style:jaye-glimpse-ultra-short-v18', 'fc88ba35aee2'],
  ['style:demi-devi-cinematic-motion-v20', '42e81be84593'],
  ['style:jaye-visible-redesign-v22', 'c82b083138f0'],
  ['style:jaye-glimpse-clear-glass-and-contextual-emblem', 'e6bc31a96b04'],
  ['style:glimpse-no-visible-body-final', 'f0bc5b4342c0'],
  ['style:experimental-worlds-glass-emblem-normal-type-v1', '1f72012ab5e3'],
  ['style:jaye-transparent-glimpse-experimental-worlds-final', '106f851e2aac'],
  ['style:jaye-optional-image-backgrounds-v1', '8b08cbb9820f'],
  ['style:jaye-final-transparency-adjustment', '7b7ab06f3e74'],
  ['style:jaye-interfaces-and-demi-impact-v21', '5ffb853e366d'],
  ['style:jaye-final-transparency-and-ice-saturn-pass', '80ab17ca1bac'],
  ['style:jaye-main-scroll-demi-label-cleanup', '1c2e88bd01e0'],
  ['style:jaye-gateway-wordmark-only', 'a28fb97298c0'],
  ['style:jaye-peak-star-pass', 'f46d152acbb1'],
  ['style:jaye-cinematic-ignition', 'f8c028f35ada'],
  ['style:demi-devi-midnight-blue-final-v3', 'c9f5fb570792'],
  ['style:experimental-worlds-hard-glass-normal-type-v4', '058cf1a44df6'],
  ['style:experimental-worlds-normalize-all-typography-v5', 'a71f92c082bc'],
  ['style:experimental-worlds-obsidian-glass-v6', 'e3326a4ac7f8'],
  ['style:jaye-entrance-peak-motion-v1', '90f6c7b04a30'],
  ['style:jaye-entrance-long-cinematic-v2', 'c61ed1420204'],
  ['style:jaye-entrance-visible-long-v3', '44ae71b4cb88'],
  ['style:jaye-entrance-once-v1-css', '1446469d0302'],
  ['style:jaye-wordmark-j-legibility-fix-v1', 'ec5e9fa2da8b'],
  ['style:demi-devi-hard-effect-v1', 'e0f45a323b08'],
  ['style:jaye-glimpse-obsidian-thumbnail-pass-v1', 'ba04e264782c'],
  ['style:premium-gap-and-glimpse-neutral-v2', 'a8b4de65e4ca'],
  ['style:glimpse-true-obsidian-and-gap-correction-v3', 'bd9b094206ff'],
  ['style:jaye-hard-correction-v4', '2fa8f76d2286'],
  ['style:targeted-mobile-archive-and-glimpse-correction-v6', '4f5b6eba6648'],
  ['style:gateway-inside-art-gap-fix-v8', '96d8ab9b2ee9'],
  ['style:jaye-two-interface-redesign-v10', '2520c0aa18a8'],
  ['style:jaye-seven-one-emblem-upgrade', '53b3330980a1'],
  ['style:glimpse-fully-transparent-no-frame-v1', '2998f294f482'],
  ['style:glimpse-panel-body-transparency-final-v2', '136a4423dc71'],
  ['style:demi-literary-archive-redesign', '5a63d62d43a3'],
  ['style:demi-older-story-readability-fix', '5a52b726e796'],
  ['style:jaye-spacehole-glimpse-worlds-final-v1', '0ef774c3d5bd'],
  ['style:jaye-saturn-neutral-and-glimpse-transparent-final-fix', 'b575a829f0e8'],
  ['style:jaye-actual-100-percent-transparent-glimpse-experimental-worlds', 'eb2b368be43f'],
  ['style:jaye-glimpse-experimental-99-percent-transparent', 'f7291b84ed79'],
  ['style:jaye-only-demi-parent-transparency', 'a8e80a72345a'],
  ['style:jaye-floating-controls-system', '631d36da0684'],
  ['style:jaye-edge-containment-v1', 'aca7c0d4970e'],
  ['style:jaye-archive-premium-v1', '7b78bf936655'],
  ['style:jaye-section-selector-v1', '02ee7773162f'],
  ['style:jaye-demi-cat-glass-v1', '60b2af2a6aa9'],
  ['style:jaye-signature-lines-v1', '74096245adba'],
  ['script:#cbe2492cdd95', 'cbe2492cdd95'],
  ['script:#00b6e53a1cdd', '00b6e53a1cdd'],
  ['script:#e67d18499962', 'e67d18499962'], // Cat chat script: wording of its status/error strings made plain at the owner's request (was #1a1e44693a52); logic unchanged
  ['script:#477ab436b027', '477ab436b027'],
  ['script:#785c2cd21f07', '785c2cd21f07'],
  ['script:#ebbb714cea2d', 'ebbb714cea2d'],
  ['script:single-file-view-router', '8d254e2858cc'],
  ['script:jarchive-systems-12-14-script-v1', '977d13fcfdef'],
  ['script:jarchive-bilingual-layer-v1', '85aefe39616d'],
  ['script:parent-space-navigation-v1', '5a5f78922ba5'],
  ['script:jaye-section-identities', '06272350d92b'],
  ['script:jaye-presentation-interactions-v2', 'e35e278006d0'],
  ['script:jaye-definitive-motion-v3', '4cdaa4f9b52e'],
  ['script:jaye-cinematic-intro', '32d45fdab093'],
  ['script:demi-devi-move-to-document-overlay', '4b674dd56c34'],
  ['script:jaye-contextual-emblem-rotation', '348cb80ce31f'],
  ['script:jaye-tornado-page-background', '5079f20a4c8e'],
  ['script:jaye-starburst-graph-runtime', 'b04ddda72f7e'],
  ['script:jaye-optional-image-backgrounds-runtime-v1', '270c1f3d2480'],
  ['script:jaye-main-scroll-demi-shree-cleanup', '6d0f29a23ad0'],
  ['script:jaye-entrance-peak-motion-controller', '4c824dd18f8d'],
  ['script:jaye-entrance-visible-long-controller-v3', 'b5fb4c39cc44'],
  ['script:jaye-entrance-once-v1', 'c9bad47281cd'],
  ['script:jaye-global-background-video-toggle-runtime', 'f4c9e8d87e9e'],
  ['script:jaye-archive-orbit', '32b4a8cb7c1e'],
  ['script:jaye-section-selector-script-v1', '90d6ba996994'],
  ['script:jaye-press-feedback-v1', '750b589a1e20'],
  ['style:jaye-ux-polish-v1', 'dedf3cea39fa'],
  ['style:jaye-switch-main-only-v1', '79aac2ccc7a3'],
  ['style:jaye-archive-touch-guard-v1', 'a5ca5d5f96c3'],
  ['style:jaye-archive-book-v1', '72daef21df3f'],
  ['script:jaye-archive-book-script-v1', 'a39d8c09e128'],
]

// The only existing block whose content may change, and only in its url(...) values: Phase 1 replaces two data-URI textures.
const MAY_CHANGE = 'style:jaye-premium-atmospheric-materials'
const MAY_CHANGE_MASKED = '9c08844336dd' // sha12 of the block with every url(...) replaced by url(X)

// The one block that does not close all its brackets: the last keyframe of @keyframes jayePeakEmblem ends "drop-shadow(...)}" with one ")"
// missing. Owner decision D3: leave it untouched. It stays inline, in place.
const KNOWN_OPEN = ['jaye-entrance-peak-motion-v1']

// Declarations the Baew bubble and widget read from the page. [block id, name, value], in document order.
const TOKEN_NAMES = ['--jaye-edge', '--jaye-edge-strong', '--jaye-glass', '--jaye-highlight', '--font-ui', '--font-editorial']
const TOKENS = [
  ["jaye-reflective-obsidian", "--font-ui", "ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif"],
  ["jaye-reflective-obsidian", "--font-editorial", "Georgia,\"Times New Roman\",serif"],
  ["jaye-reflective-obsidian", "--font-ui", "ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif"],
  ["jaye-reflective-obsidian", "--font-editorial", "Georgia,\"Times New Roman\",serif"],
  ["jaye-premium-craft-pass", "--jaye-edge", "rgba(137,150,170,.28)"],
  ["jaye-cinematic-art-direction-v1", "--font-ui", "ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif"],
  ["jaye-cinematic-art-direction-v1", "--font-editorial", "Georgia,\"Times New Roman\",serif"],
  ["jaye-floating-controls-system", "--jaye-edge", "rgba(214,224,240,.2)"],
  ["jaye-floating-controls-system", "--jaye-edge-strong", "rgba(228,236,248,.38)"],
  ["jaye-floating-controls-system", "--jaye-glass", "rgba(11,13,20,.86)"],
  ["jaye-floating-controls-system", "--jaye-highlight", "inset 0 1px 0 rgba(255,255,255,.08)"],
]

// Baew runtime sources (no build output): src/**, api/**, and the committed strobi-widget.js.
// api pin re-taken on purpose when api/chat.js (Cat AI only; owner-requested) started using the brain in lib/cat-brain/ (and again for its prompt, fallback and no-full-stop changes). Baew's endpoint (api/strobi-guide.js) is unchanged.
const BAEW = { src: '2d9b476930b54acd', srcFiles: 13, api: 'f33e0385ad2ad733', apiFiles: 4, widgetJs: '06c2559fbc5f5751' }

// ---- helper self-tests: prove the guards can fail -------------------------------------------------------------------------------
test('cssBalance sees a missing parenthesis, a stray closer, and ignores brackets inside strings and comments', () => {
  assert.equal(cssBalance('a{color:red}b{margin:0}').balanced, true)
  assert.equal(cssBalance('a::before{content:"(" } /* ) */ b{c:d}').balanced, true)
  const open = cssBalance('@keyframes k{to{filter:drop-shadow(0 0 12px rgba(1,2,3,.14)}}')
  assert.deepEqual({ paren: open.paren, brace: open.brace }, { paren: 1, brace: 0 })
  assert.equal(open.balanced, false)
  assert.equal(cssBalance('a{b:c}}').low.brace, -1)
})

test('linkViolations accepts a stylesheet placed after the last pre-<main> style and rejects every other placement', () => {
  const link = (extra = '') => `<link rel="stylesheet" href="/css/x.css" data-jaye-source="css/x.css"${extra}>`
  const page = (before, after, mid = '') => `<html><head><style id="a">a{}</style></head><body>${before}<style id="b">b{}</style>${mid}${after}<main></main><style id="late">c{}</style></body></html>`
  assert.deepEqual(linkViolations(page('', link())), [])
  assert.deepEqual(linkViolations(page('', '')), [], 'no link, nothing to check')
  assert.ok(linkViolations(page(link(), '')).length, 'before the last pre-main style')
  assert.ok(linkViolations(`<html><body><style id="b">b{}</style><main></main>${link()}</body></html>`).length, 'after <main>')
  assert.ok(linkViolations(page('', link(' media="print"'))).length, 'print-only trick')
  assert.ok(linkViolations(page('', link(' onload="this.rel=\'stylesheet\'"'))).length, 'onload trick')
  assert.ok(linkViolations(page('', link(' async'))).length, 'async')
  assert.ok(linkViolations(page('', '<link rel="preload" href="/css/x.css" data-jaye-source="css/x.css">')).length, 'not rel=stylesheet')
})

// ---- the page ---------------------------------------------------------------------------------------------------------------------
test('loadPage() is index.html itself while no stylesheet is linked from a file', () => {
  if (!/data-jaye-source=/.test(html)) assert.equal(page, html)
  else assert.ok(!/data-jaye-source=/.test(page), 'every data-jaye-source link is re-inlined')
})

test('every <style> block closes all of its brackets; the single known exception is pinned exactly', () => {
  const open = styles.filter((b) => !cssBalance(b.body).balanced).map((b) => b.id)
  assert.deepEqual(open, KNOWN_OPEN, 'a block that does not close its brackets swallows every rule after it once stylesheets are joined; close it, or (owner decision) change KNOWN_OPEN')
  const known = styles.find((b) => b.id === KNOWN_OPEN[0])
  const b = cssBalance(known.body)
  assert.deepEqual({ paren: b.paren, brace: b.brace, bracket: b.bracket }, { paren: 1, brace: 0, bracket: 0 }, 'owner decision D3: leave jaye-entrance-peak-motion-v1 exactly as it is')
})

test('the unclosed block stays before the two entrance blocks that override it with !important', () => {
  const at = (id) => styles.findIndex((b) => b.id === id)
  assert.ok(at(KNOWN_OPEN[0]) >= 0)
  assert.ok(at(KNOWN_OPEN[0]) < at('jaye-entrance-long-cinematic-v2'), 'before jaye-entrance-long-cinematic-v2')
  assert.ok(at(KNOWN_OPEN[0]) < at('jaye-entrance-visible-long-v3'), 'before jaye-entrance-visible-long-v3')
})

test('no existing block is removed or reordered (new blocks may be added)', () => {
  const keys = all.map((b) => b.key)
  let at = 0
  for (const [key] of BLOCKS) {
    const found = keys.indexOf(key, at)
    if (found < 0) {
      assert.fail(keys.includes(key) ? `block moved out of order: ${key}` : `block removed or its content changed (unnamed): ${key}`)
    }
    at = found + 1
  }
})

test('existing blocks are byte-identical, except the url(...) values of the one block Phase 1 may touch', () => {
  const changed = []
  for (const [key, hash] of BLOCKS) {
    if (key.includes(':#') || key.startsWith('script-src:')) continue
    const block = byKey.get(key)
    if (!block) { changed.push(`${key} (missing)`); continue }
    if (key === MAY_CHANGE) {
      if (sha12(block.body.replace(/url\([^)]*\)/g, 'url(X)')) !== MAY_CHANGE_MASKED) changed.push(`${key} (changed beyond its url(...) values)`)
      continue
    }
    if (sha12(block.body) !== hash) changed.push(key)
  }
  assert.deepEqual(changed, [], 'existing <style>/<script> blocks must not be edited')
})

test('the Baew-read tokens and the existing --font-* tokens keep every declaration; no file redeclares them', () => {
  const sources = [...styles]
  try {
    for (const f of readdirSync(join(root, 'css'))) if (f.endsWith('.css')) sources.push({ id: `css/${f}`, key: `file:${f}`, body: readFileSync(join(root, 'css', f), 'utf8') })
  } catch { /* no css/ folder yet */ }
  const names = TOKEN_NAMES.map((n) => n.replace(/-/g, '\\-')).join('|')
  const actual = tokenDeclarations(sources, `(?:${names})(?![\\w-])`).filter((d) => TOKEN_NAMES.includes(d.name))
  const expected = TOKENS.map(([block, name, value]) => ({ block, name, value }))
  assert.deepEqual(actual, expected, 'new tokens use new names (--glass-*, --motion-*); --jaye-edge, --jaye-edge-strong, --jaye-glass, --jaye-highlight and the existing --font-* are not redeclared or changed')
})

test('the Baew widget stylesheet keeps its place in the cascade and its script stays the only external one, deferred, in head', () => {
  const link = '<link rel="stylesheet" href="/strobi-widget.css">'
  assert.equal(page.split(link).length - 1, 1, 'exactly one widget stylesheet link')
  const at = page.indexOf(link)
  const before = styles.find((b) => b.id === 'jaye-global-background-video-toggle-styles')
  const after = styles.find((b) => b.id === 'glimpse-remove-vinyl-mark')
  assert.ok(before.index < at && at < after.index, 'between jaye-global-background-video-toggle-styles and glimpse-remove-vinyl-mark')
  const ext = all.filter((b) => b.src)
  assert.equal(ext.length, 1, 'one external script (archive-book also counts them)')
  assert.match(ext[0].attrs, /^src="\/strobi-widget\.js" defer$/)
  assert.ok(ext[0].index < page.indexOf('</head>'), 'in head')
})

test('the Baew runtime sources are untouched (src/**, api/**, committed strobi-widget.js)', () => {
  const src = treeDigest('src')
  const api = treeDigest('api')
  const widget = sha256(readFileSync(join(root, 'strobi-widget.js'))).slice(0, 16)
  assert.deepEqual({ src: src.digest, srcFiles: src.files }, { src: BAEW.src, srcFiles: BAEW.srcFiles }, 'src/** changed')
  assert.deepEqual({ api: api.digest, apiFiles: api.files }, { api: BAEW.api, apiFiles: BAEW.apiFiles }, 'api/** changed')
  assert.equal(widget, BAEW.widgetJs, 'strobi-widget.js changed: npm run build rewrites this tracked file, so build only in a scratch copy')
})

test('stylesheets loaded from files follow the placement rule on the real page', () => {
  assert.deepEqual(linkViolations(html), [])
})
