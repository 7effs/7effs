// Additive test for the Stage 2 polish block: closing JAYE scene removed, Experimental World frame, Glimpse glass v2, footer link, pill switch.
// It pins what keeps that safe: one balanced block ahead of <main>, pinned markup/scripts of the switch untouched, the Instagram nav gone,
// the footer a real, safe, 44px link, and the entrance trim only ever acting through the intro's own skip control.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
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
  // New props are namespaced; the Baew bubble block only re-values the widget's existing palette props, scoped to .strobi-bubble.
  for (const p of props) assert.match(p, /^--(?:(?:glass|motion)-|(?:bb|bb-hi|bb-dim|glass|glass-hi|rim-lo|rim-hi|pill-a|pill-b|pill-edge|jaye|tail-fill)$)/, p)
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
  assert.match(js, /seen\?60:8300/)
  assert.match(js, /sessionStorage\.getItem\('jaye-intro-seen'\)/)
  assert.match(js, /sessionStorage\.setItem\('jaye-intro-seen','1'\)/)
  assert.match(js, /prefers-reduced-motion: reduce/)
  assert.match(js, /catch\(e\)\{\}/)
  assert.doesNotMatch(js, /classList\.(?:add|remove)|\.remove\(\)|innerHTML|localStorage|\.hidden\s*=/, 'it only clicks skip; the pinned controller does the closing')
})

test('Instagram: a glass icon button in the top-left corner (safe link, accessible name) plus the footer credit', () => {
  const nav = /<nav aria-label="Social link" class="glimpse-contact"><a ([^>]*)><svg[^>]*aria-hidden="true"[\s\S]*?<\/svg><\/a>(?:<svg aria-hidden="true" class="ig-katana"[\s\S]*?<\/svg>)?<\/nav>/.exec(page)
  assert.ok(nav, 'one icon-only link in the social nav')
  assert.match(nav[1], /href="https:\/\/www\.instagram\.com\/cvechz"/)
  assert.match(nav[1], /target="_blank"/)
  assert.match(nav[1], /rel="noopener noreferrer"/)
  assert.match(nav[1], /aria-label="[^"]*Instagram[^"]*"/)
  assert.ok(page.indexOf('class="glimpse-contact"') < page.indexOf('id="archive-home"'), 'it comes before the hero')
  assert.match(nav[0], /<circle[^>]*\/><path/, 'head and shoulders')
  assert.match(css, /html main>nav\.glimpse-contact a\{[^}]*width:52px;height:30px[^}]*border-radius:9px/)
  assert.doesNotMatch(nav[0], /<rect|<path d="M12 2|r=".6"/, 'an account (person) symbol, not the Instagram logo')
  assert.match(css, /html main>nav\.glimpse-contact a\{[^}]*backdrop-filter:blur\(var\(--glass-blur\)\)/)
  assert.match(css, /html main>nav\.glimpse-contact a::before\{[^}]*conic-gradient\(from 200deg/)
  assert.match(css, /html main>nav\.glimpse-contact a:focus-visible\{[^}]*outline:2px/)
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

test('skip link: first element in <body>, targets <main id="jaye-main">, never changes location.hash, and the intro hides it through the pinned rule', () => {
  assert.match(page, /<body>\s*<a class="jaye-skip-link" href="#jaye-main">Skip to main content<\/a>/)
  assert.ok(page.includes('<main>'), 'the pinned style-order tests look for a bare <main>, so the target id and tabindex are set by the script')
  const sk = all.find((b) => b.key === 'script:jaye-skip-link-v1')
  assert.ok(sk && sk.index < mainAt)
  assert.match(sk.body, /preventDefault\(\)/)
  assert.match(sk.body, /m\.id='jaye-main'/)
  assert.doesNotMatch(sk.body.replace(/\/\*[\s\S]*?\*\//g, '').split('addEventListener')[0], /querySelector\('main'\)/, 'main is not parsed yet when this script runs, so it must be looked up inside the click handler')
  assert.doesNotMatch(sk.body, /location|hash/)
  assert.match(css, /\.jaye-skip-link:focus\{transform:none;outline:2px/)
  assert.ok(page.includes('html.jaye-intro-active body > :not(#jaye-intro-v1){visibility:hidden!important}'), 'the pinned intro rule that hides body children also hides the link')
})

test('switch hit area: the pill is drawn inside a transparent 6px border, so the target is at least 32px on both axes', () => {
  assert.match(css, /html #jaye-background-switch\{[^}]*width:calc\(var\(--glass-switch-w\) \+ 12px\)[^}]*height:calc\(var\(--glass-switch-h\) \+ 12px\)[^}]*border:6px solid transparent/)
  assert.match(css, /html #jaye-background-switch\{[^}]*background-clip:padding-box/)
  assert.doesNotMatch(css.match(/html #jaye-background-switch\{[^}]*\}/)[0], /backdrop-filter/, 'a blur would paint over the transparent hit area')
  assert.match(css, /html \.jaye-readout \.jr-trigger\{min-height:24px/)
})

test('SCROLL TO ENTER: same element and place, no endless bobbing, tight bold type and a stepped blinking square, still when motion is reduced', () => {
  assert.ok(page.includes('<div aria-hidden="true" class="hero-floorline"><span></span><span>SCROLL TO ENTER</span></div>'), 'markup unchanged')
  assert.match(css, /hero-floorline>span:last-child\{animation:none!important;[^}]*font:700 \.66rem\/1 "Helvetica Neue"[^}]*letter-spacing:\.005em/)
  const cue = css.match(/@keyframes jayeCueBlink\{[^@]*?\}\}/)?.[0] ?? ''
  assert.match(cue, /opacity/)
  assert.doesNotMatch(cue, /(?:width|height|top|left|margin|transform)\s*:/)
  assert.match(css, /prefers-reduced-motion:reduce\)\{html #archive-home \.hero-floorline>span:first-child\{animation:none/)
})

test('footer credit has no arrow glyph; it stays a plain underlined link', () => {
  assert.doesNotMatch(css, /main>footer>a::after/)
  assert.doesNotMatch(css, /2197/)
})

test('tap targets in the Baew and Cat AI areas are enlarged by page CSS only (coarse pointers for Baew); no Baew source or build output is touched', () => {
  assert.match(css, /@media\(pointer:coarse\)\{html \.strobi-mascot-wrap \.hide-strobi::after\{content:"";position:absolute;inset:-9px\}\}/)
  assert.match(css, /html \.node-ai-context\{min-height:32px\}/)
  assert.match(css, /html \.node-ai-context input\{width:18px;height:18px/)
})

test('Parent Space: the Saturn artwork is replaced by a still katana cut, with no animation, and only decorative spans are touched', () => {
  assert.match(css, /html \.parent-interface-entry \.parent-entry-saturn\{[^}]*animation:none!important[^}]*url\("data:image\/svg\+xml,/)
  assert.match(css, /\.parent-entry-saturn>\*\{display:none!important\}/)
  assert.match(css, /html \.parent-space-atlas-visual::before\{[^}]*animation:none!important[^}]*url\("data:image\/svg\+xml,/)
  assert.match(css, /\.parent-space-constellation>text:first-of-type\{display:none\}|\.parent-space-constellation>text:first-of-type,/)
  assert.ok(page.includes('<span aria-hidden="true" class="parent-entry-saturn">'), 'the decorative span stays in the markup')
  const art = css.match(/url\("(data:image\/svg\+xml,[^"]+)"\)/g) ?? []
  assert.equal(art.length, 2)
  for (const u of art) {
    const svg = decodeURIComponent(u.slice(5, -2).replace('data:image/svg+xml,', ''))
    assert.doesNotMatch(svg, /<animate|<set |@keyframes|<script|href=|<image/, 'a still, self-contained drawing')
  }
  assert.doesNotMatch(css.slice(css.indexOf('7 Parent Space')), /saturn-planet|saturn\.webp|saturn-planet\.webp/, 'no texture or planet image is used')
})

test('Parent Space entry card heights (owner-tuned): desktop clamp, then the narrower floors', () => {
  assert.match(css, /@media\(min-width:881px\)\{html \.parent-interface-entry\{min-height:clamp\(516px,55\.2vw,720px\)\}\}/)
  for (const [max, px] of [[880, 402], [820, 327], [680, 305], [480, 273], [375, 300], [340, 344]]) {
    assert.ok(css.includes(`@media(max-width:${max}px){html .parent-interface-entry{min-height:${px}px}}`), `${max}px floor is ${px}px`)
  }
})

test('hero emblem removed and phone title offset; Baew bubble is neutral glass without backdrop blur and sizes to its text', () => {
  assert.match(css, /html #archive-home \.hero-signature\{display:none!important\}/, 'the compass emblem is removed')
  assert.match(css, /@media\(max-width:760px\)\{html #archive-home \.hero-composition\{margin-top:max\(0px,calc\(19\.4vh - 116px\)\);margin-top:max\(0px,calc\(19\.4svh - 116px\)\)\}\}/)
  assert.match(css, /html main>nav\.glimpse-contact\{position:absolute;top:19px;left:-9px/)
  const rule = css.match(/html \.strobi-widget \.strobi-bubble\{[^}]*\}/)[0]
  assert.match(rule, /width:fit-content/)
  assert.match(rule, /-webkit-backdrop-filter:none;backdrop-filter:none/)
  assert.doesNotMatch(rule, /blur\(/)
  assert.match(css, /html \.strobi-widget:not\(\[data-vibe=freaky\]\) \.strobi-bubble\{--bb:/)
  // Liquid glass look (conic Fresnel rim + sheen) on a body that is at least 90% opaque, so the page never shows through the text.
  assert.match(rule, /conic-gradient\(from 200deg/)
  const bodyAlphas = [...rule.matchAll(/linear-gradient\(135deg,rgba\(var\(--glass\),([.\d]+\)),rgba\(var\(--glass\),([.\d]+)\)/g)]
  assert.ok(bodyAlphas.length === 1 && Number(bodyAlphas[0][1].replace(')', '')) >= 0.9 && Number(bodyAlphas[0][2]) >= 0.9)
  // The quick-help and note rows must keep fitting on one line, so the bubble is never taller than before.
  assert.match(css, /\.strobi-bubble p\{font-size:12px/)
  assert.match(css, /\.quick-help-actions\{gap:2px 4px\}/)
})

test('Cat AI and Experimental Worlds entry cards share one deep midnight body with a firmer edge', () => {
  const r = css.match(/html #archive-home \.hero-entry-grid>\.cat-chat-mini,html #archive-home \.hero-entry-grid>\.archive-entry\{[^}]*\}/)[0]
  assert.match(r, /background:linear-gradient\(115deg,rgba\(13,19,34,\.97\)/)
  assert.match(r, /border-color:rgba\(158,178,212,\.4\)!important/)
})

test('Baew bubble body is a lighter steel than the dark sections it floats over, with darker pill buttons for contrast', () => {
  const v = css.match(/\.strobi-bubble\{--bb:[^}]*\}/)[0]
  assert.match(v, /--glass:42,52,72/)
  assert.match(v, /--pill-a:20,26,40/)
})

test('hero text keeps a dark halo over the photo, and the contact pill has a larger invisible touch area', () => {
  assert.match(css, /html #archive-home \.hero-composition p\.jaye-sig\{color:#e6ebf3;text-shadow:/)
  assert.match(css, /\.hero-name-second\{text-shadow:0 1px 2px rgba\(0,0,0,\.6\)/)
  assert.match(css, /html main>nav\.glimpse-contact a::after\{content:"";position:absolute;inset:-7px -6px\}/)
})

test('contact button: the whole button changes shape (pill <-> round bead with a butterfly) every 5 s, with no needless background work', () => {
  const nav = /<nav aria-label="Social link" class="glimpse-contact">([\s\S]*?)<\/nav>\s*<script>([\s\S]*?)<\/script>/.exec(page)
  assert.ok(nav, 'the swap script sits right after the nav')
  const link = /<a [^>]*>[\s\S]*?<\/a>/.exec(nav[1])[0]
  assert.equal((link.match(/<svg/g) || []).length, 2, 'account symbol + butterfly, both inside the one link')
  assert.equal((link.match(/aria-hidden="true"/g) || []).length, 2, 'both glyphs hidden from assistive tech; the link keeps its own name')
  assert.match(link, /class="ig-main"/)
  assert.match(link, /class="ig-alt"/)
  assert.ok(!/ig-katana/.test(page), 'the katana overlay is gone')
  const js = nav[2].replace(/\/\*[\s\S]*?\*\//g, '')
  assert.match(js, /setInterval\([\s\S]*?,5000\)/, 'one 5-second timer')
  assert.match(js, /clearInterval/, 'the timer is cleared when it should not run')
  for (const gate of ['document.hidden', 'IntersectionObserver', 'prefers-reduced-motion', 'jaye-intro-active', 'visibilitychange'])
    assert.ok(js.includes(gate), 'runs only when allowed: ' + gate)
  assert.ok(!/requestAnimationFrame|setTimeout/.test(js), 'no frame loop or chained timeouts')
  const css = page.slice(page.indexOf('<style id="jaye-stage2-polish-v1">'), page.indexOf('</style>', page.indexOf('<style id="jaye-stage2-polish-v1">')))
  assert.match(css, /a\.is-alt\{width:30px;margin:0 11px;border-radius:15px\}/, 'the pill narrows to a round bead, keeping its footprint')
  assert.match(css, /a\.is-alt \.ig-alt\{opacity:1/)
  assert.match(css, /prefers-reduced-motion:reduce\)\{[^@]*\.ig-alt\{display:none\}/, 'reduced motion never shows the bead state')
})

test('performance: lighter tap burst and offscreen animation pause are additive and bounded', () => {
  const lite = /<script>\/\* jaye-tap-burst-lite-v1[\s\S]*?<\/script>/.exec(page)
  assert.ok(lite, 'tap-burst trimmer present')
  assert.match(lite[0], /L\.childElementCount>3/, 'at most 3 bursts alive')
  assert.ok(!/setInterval|requestAnimationFrame/.test(lite[0].replace(/\/\*[\s\S]*?\*\//g, '')), 'no loop: it only reacts to inserted bursts')
  const pause = /<script>\/\* jaye-offscreen-anim-pause-v1[\s\S]*?<\/script>/.exec(page)
  assert.ok(pause, 'offscreen pause present')
  const js = pause[0].replace(/\/\*[\s\S]*?\*\//g, '')
  assert.match(js, /\.strobi-widget/, 'Baew is never touched')
  assert.match(js, /position==="fixed"/, 'fixed elements are never paused')
  assert.match(js, /jaye-intro-active/, 'starts only after the intro')
  assert.match(js, /mine\.has\(a\)/, 'only animations it paused are resumed')
  assert.ok(!/setInterval|requestAnimationFrame/.test(js), 'no polling loop')
  const css = page.slice(page.indexOf('<style id="jaye-stage2-polish-v1">'), page.indexOf('</style>', page.indexOf('<style id="jaye-stage2-polish-v1">')))
  assert.match(css, /#touchFxLayer \.touch-streak\{box-shadow:none\}/)
})

test('scroll hardening: a swipe that starts on the Baew bubble passes to the page, and an Archive view keeps its scroll position while the pages are re-measured', () => {
  const css = page.slice(page.indexOf('<style id="jaye-stage2-polish-v1">'), page.indexOf('</style>', page.indexOf('<style id="jaye-stage2-polish-v1">')))
  assert.match(css, /html \.strobi-bubble \.bubble-scroll\{overscroll-behavior:auto\}/)
  const js = /<script>\/\* jaye-archive-scroll-hold-v1[\s\S]*?<\/script>/.exec(page)
  assert.ok(js, 'scroll-hold script present')
  const code = js[0].replace(/\/\*[\s\S]*?\*\//g, '')
  assert.match(code, /data-archive-view/)
  assert.match(code, /indexOf\('interface-'\)===0/, 'only while an Archive view is open')
  assert.match(code, /addEventListener\('resize'/)
  assert.match(code, /style\.minHeight=Math\.ceil\(d\.documentElement\.scrollHeight\)/, 'holds the current document height')
  assert.match(code, /setTimeout\(release,600\)/, 'and lets go again after the re-measure')
  assert.ok(!/scrollTo|scrollIntoView|requestAnimationFrame|setInterval/.test(code), 'it never moves the page itself')
})

test('Baew mascot: no tilted orbit ring, halo without a blur filter; tap-burst layer rests while the page scrolls', () => {
  const css = page.slice(page.indexOf('<style id="jaye-stage2-polish-v1">'), page.indexOf('</style>', page.indexOf('<style id="jaye-stage2-polish-v1">')))
  assert.match(css, /html \.strobi-widget \.strobi-mascot-wrap::before,html \.strobi-widget\.bubble-open \.strobi-mascot-wrap::before\{content:none;display:none\}/, 'ring removed, also beats the .bubble-open rule')
  const glow = /html \.strobi-widget \.mascot-glow\{([^}]*)\}/.exec(css)[1]
  assert.match(glow, /filter:none/)
  assert.match(glow, /radial-gradient/)
  assert.ok(!/blur\(/.test(glow), 'halo is a gradient, not a blur filter')
  const js = /<script>\/\* jaye-scroll-calm-v1[\s\S]*?<\/script>/.exec(page)
  assert.ok(js, 'scroll-calm script present')
  const code = js[0].replace(/\/\*[\s\S]*?\*\//g, '')
  assert.match(code, /getElementById\('touchFxLayer'\)/)
  assert.match(code, /addEventListener\('scroll'[\s\S]*?\{passive:true\}\)/)
  assert.match(code, /style\.display='none'/)
  assert.match(code, /setTimeout\([\s\S]*?,160\)/, 'comes back 160 ms after scrolling stops')
  assert.ok(!/preventDefault|requestAnimationFrame|setInterval/.test(code))
})

test('artwork performance: Archive and Demi artwork carry no filters on moving content; Baew does not scan the page for somewhere to dodge', () => {
  const css = page.slice(page.indexOf('<style id="jaye-stage2-polish-v1">'), page.indexOf('</style>', page.indexOf('<style id="jaye-stage2-polish-v1">')))
  assert.match(css, /html \.archive-gateway-art\{filter:none\}/, 'no drop-shadow around the whole orbit')
  const halo = /html \.archive-gateway-art::before\{([^}]*)\}/.exec(css)[1]
  assert.match(halo, /filter:none/)
  assert.match(halo, /radial-gradient/)
  assert.match(css, /html #demi-system \.demi-astrolabe-art\{filter:none\}/)
  assert.match(css, /html #demi-system #demiGate \.demi-gate-core\{filter:none;animation:demiGlassCoreLite 4\.6s ease-in-out infinite!important\}/)
  const kf = /@keyframes demiGlassCoreLite\{([\s\S]*?)\}\}/.exec(css)[1]
  assert.ok(!/filter|box-shadow|blur/.test(kf), 'the Demi core float is transform-only')
  assert.match(css, /prefers-reduced-motion:reduce\)\{html #demi-system #demiGate \.demi-gate-core\{animation:none!important\}\}/, 'still stilled for reduced motion')
  const clearance = readFileSync(new URL('../src/baew/clearance.ts', import.meta.url), 'utf8')
  assert.match(clearance, /export const PAGE_CLEARANCE = false/)
  assert.match(clearance, /if \(!PAGE_CLEARANCE\) return \[\]/)
  const bundle = readFileSync(new URL('../strobi-widget.js', import.meta.url), 'utf8')
  assert.ok(bundle.includes('function Pr(e,t){if(!0)return[];let n=Nr(e,t),'), 'committed bundle: the content scan returns nothing')
})

test('opening intro: sheens/sweeps (pseudo-elements) are held still behind the overlay, and the Archive orbit loop sleeps until the intro lifts', () => {
  const css = page.slice(page.indexOf('<style id="jaye-stage2-polish-v1">'), page.indexOf('</style>', page.indexOf('<style id="jaye-stage2-polish-v1">')))
  const sel = 'html.jaye-intro-active body :not(#jaye-intro-v1):not(#jaye-intro-v1 *)'
  assert.ok(css.includes(`${sel}::before,${sel}::after{animation-play-state:paused!important}`), 'pseudo-element animations are paused behind the intro')
  assert.ok(css.includes('html.jaye-intro-active #archiveInterfaces .archive-gateway-art{translate:0 -400vh}'), 'orbit parked while the intro is up (translate only, no layout change)')
  assert.ok(!/jaye-intro-active #archiveInterfaces \.archive-gateway-art\{[^}]*(display|visibility|height|width|position|margin)/.test(css), 'nothing that changes layout')
  // the page's own element-level rule that this one completes is still there
  assert.ok(page.includes('html.jaye-intro-active body :not(#jaye-intro-v1):not(#jaye-intro-v1 *){animation-play-state:paused!important}'))
})

test('homepage to Archive gap: a further 5% over jaye-home-archive-gap-plus-five', () => {
  const css = page.slice(page.indexOf('<style id="jaye-stage2-polish-v1">'), page.indexOf('</style>', page.indexOf('<style id="jaye-stage2-polish-v1">')))
  const base = /jaye-home-archive-gap-plus-five">[\s\S]*?margin-block-start:clamp\(([\d.]+)px,([\d.]+)vw,([\d.]+)px\)!important[\s\S]*?max-width:680px\)\{[^}]*margin-block-start:([\d.]+)px!important/.exec(page)
  assert.ok(base, 'existing +5% block found')
  const [lo, vw, hi, phone] = base.slice(1).map(Number)
  const up = /html body>main>#archiveInterfaces\.archive-interface-launcher\{margin-block-start:clamp\(([\d.]+)px,([\d.]+)vw,([\d.]+)px\)!important\}\s*@media\(max-width:680px\)\{html body>main>#archiveInterfaces\.archive-interface-launcher\{margin-block-start:([\d.]+)px!important\}\}/.exec(css)
  assert.ok(up, 'new gap override present')
  const got = up.slice(1).map(Number), want = [lo, vw, hi, phone].map(v => v * 1.05)
  got.forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 0.01, `value ${i}: ${v} vs ${want[i].toFixed(3)}`))
  assert.ok(page.indexOf('jaye-home-archive-gap-plus-five') < page.indexOf('<style id="jaye-stage2-polish-v1">'), 'comes after the block it builds on')
})

test('Glimpse heading: eye mark removed, word nudged lower with translate only', () => {
  const css = page.slice(page.indexOf('<style id="jaye-stage2-polish-v1">'), page.indexOf('</style>', page.indexOf('<style id="jaye-stage2-polish-v1">')))
  assert.ok(css.includes('html #glimpse .glimpse-heading>.section-sigil{display:none!important}'), 'the mark in front of "Glimpse" is hidden')
  assert.ok(css.includes('@media(max-width:600px){html #glimpse .glimpse-room-copy .glimpse-heading{translate:0 clamp(10px,4vw,16px)}}'), 'on phones the word is 4vw lower (capped); wide screens have no room for a drop')
  assert.ok(!/\}html #glimpse \.glimpse-room-copy \.glimpse-heading\{translate/.test(css), 'no unconditional drop')
  assert.ok(!/#glimpse \.glimpse-heading>\.section-sigil\{[^}]*(filter|animation|transform)/.test(css), 'nothing else is done to the mark')
  // only the Glimpse mark: the other sections keep theirs
  assert.ok(!/html \.section-sigil\{display:none/.test(css) && !/html #(?!glimpse)[\w-]+ [^{]*\.section-sigil\{display:none/.test(css.slice(css.indexOf('/* 21 Glimpse'))))
})

test('hero cards arrive earlier and are hidden (not focusable, not tappable) until they start', () => {
  const tail = css.slice(css.indexOf('@keyframes jayeCardGate'))
  assert.ok(tail.includes('@keyframes jayeCardGate{from{visibility:hidden}to{visibility:visible}}'))
  assert.ok(tail.includes('.hero-entry-grid>.cat-chat-mini{animation:jayeV3Card 3.3s cubic-bezier(.16,1,.3,1) 4.2s both,jayeCardGate .01s linear 4.2s both!important}'))
  assert.ok(tail.includes('.hero-entry-grid>.archive-entry{animation:jayeV3Card 3.5s cubic-bezier(.16,1,.3,1) 5.4s both,jayeCardGate .01s linear 5.4s both!important}'))
  assert.ok(tail.includes('@media(prefers-reduced-motion:reduce){html #archive-home.jaye-entrance-peak .hero-entry-grid>.cat-chat-mini,html #archive-home.jaye-entrance-peak .hero-entry-grid>.archive-entry{animation:none!important}}'))
  // the pinned entrance block itself is untouched: the original, slower rules are still there to be overridden
  assert.ok(page.includes('.hero-entry-grid>.cat-chat-mini{animation:jayeV3Card 3.3s cubic-bezier(.16,1,.3,1) 7.2s both!important}'))
})

test('Baew hide button gets a 24px+ hit area for a mouse too, without changing the circle', () => {
  assert.ok(css.includes('@media(pointer:fine){html .strobi-mascot-wrap .hide-strobi::after{content:"";position:absolute;inset:-3px}}'))
})

test('head: canonical and share tags are present, the title stays as the owner wrote it', () => {
  const head = page.slice(0, page.indexOf('</head>'))
  assert.ok(head.includes('<title>Je Cowww</title>'))
  for (const t of ['<link href="https://7effs.in/" rel="canonical"/>', 'property="og:type"', 'property="og:title"', 'property="og:description"', 'property="og:url"', 'property="og:image"', 'name="twitter:card"']) {
    assert.ok(head.includes(t), `head has ${t}`)
  }
  assert.ok(head.includes('<meta content="https://7effs.in/og-image.jpg" property="og:image"/>'))
  assert.ok(head.indexOf('<meta charset="utf-8"/>') < head.indexOf('property="og:title"'), 'charset stays first')
})

test('public/ ships robots.txt, sitemap.xml and the share image; vercel.json sets safe headers and no CSP', () => {
  const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
  assert.match(read('public/robots.txt'), /Disallow: \/api\/[\s\S]*Sitemap: https:\/\/7effs\.in\/sitemap\.xml/)
  assert.match(read('public/sitemap.xml'), /<loc>https:\/\/7effs\.in\/<\/loc>/)
  const jpg = readFileSync(new URL('../public/og-image.jpg', import.meta.url))
  assert.equal(jpg[0], 0xff); assert.equal(jpg[1], 0xd8)
  assert.ok(jpg.length > 5_000 && jpg.length < 300_000, `og image is ${jpg.length} bytes`)
  const cfg = JSON.parse(read('vercel.json'))
  const keys = cfg.headers.flatMap((h) => h.headers.map((x) => x.key))
  for (const k of ['X-Content-Type-Options', 'Referrer-Policy', 'X-Frame-Options', 'Permissions-Policy']) assert.ok(keys.includes(k), k)
  assert.ok(!keys.includes('Content-Security-Policy'), 'no CSP: the page has many inline scripts')
})

test('owner PIN confirm field has an accessible name', () => {
  assert.match(page, /<input id="demiOwnerConfirmPin"[^>]*aria-label="Confirm new Owner PIN"/)
})

test('music wave is centred in the button (not parked in a corner) and replaces the pause glyph while playing', () => {
  const tail = css.slice(css.indexOf('html .sound-bars{'))
  assert.ok(tail.includes('html .sound-bars{inset:0;width:auto;height:auto;margin:0;gap:3px;align-items:center;justify-content:center}'))
  assert.ok(tail.includes('html .sound-bars span{width:3px}'))
  for (const [n, h] of [[1, 8], [2, 14], [3, 10]]) assert.ok(tail.includes(`html .sound-bars span:nth-child(${n}){height:${h}px}`), `bar ${n}`)
  // one visual at a time: the glyph is hidden exactly when the wave is shown (same .playing class)
  assert.ok(tail.includes('html .sound-control.playing .sound-icon{visibility:hidden}'))
  assert.ok(page.includes('.sound-control.playing .sound-bars{display:flex}'))
  // markup and the original rules stay as they were
  assert.match(page, /<span aria-hidden="true" class="sound-bars"><span><\/span><span><\/span><span><\/span><\/span>/)
})

test('Experimental Worlds animates only transform/opacity: no left, box-shadow or stroke-dashoffset keyframes stay active', () => {
  const tail = css.slice(css.indexOf('html .postai-game-section .worlds-emblem-orbit--outer,html .postai-game-section .worlds-emblem-orbit--tilt'))
  assert.ok(tail.length > 100 && tail.length < 2000, 'section 26 exists and is the stage2 tail')
  // the three non-compositable animators are swapped for transform/opacity ones (the old keyframes stay defined but unused)
  assert.ok(tail.includes('html #postAI-open-game.postai-game-launch::after{animation-name:ewButtonGlassSweepT!important}'))
  const sweep = /@keyframes ewButtonGlassSweepT\{([^@]*?)\}\n/.exec(tail)?.[1] || ''
  assert.ok(/transform:translateX\(464%\) skewX\(-18deg\)/.test(sweep) && !/left:|width:/.test(sweep), 'sweep moves with transform only')
  assert.ok(tail.includes('html .postai-game-glyph.postai-worlds-emblem::before{animation-name:worldsSigilPulseO!important;will-change:opacity}'))
  const pulse = /@keyframes worldsSigilPulseO\{([^@]*?)\}\n/.exec(tail)?.[1] || ''
  assert.ok(pulse.includes('opacity:') && !pulse.includes('box-shadow'), 'sigil pulse is opacity only')
  assert.ok(tail.includes('html .postai-game-section .worlds-emblem-glint{animation:none!important;'), 'glint rests as a still highlight')
  // the four SVG groups keep their own keyframes and get one fixed centre (50% 50% of the viewBox) instead of a per-group box
  for (const g of ['orbit--outer', 'orbit--tilt', 'halo', 'core']) assert.ok(tail.includes(`html .postai-game-section .worlds-emblem-${g}`), g)
  assert.ok(tail.includes('transform-box:view-box!important;transform-origin:50% 50%!important'))
  // sweep distance: from left:-65% to 130% of the button, in units of the 42%-wide pseudo element
  assert.equal(Math.round((130 + 65) / 42 * 100), 464)
  // reduced motion still switches all of it off, and the original orbit keyframes are untouched
  assert.ok(page.includes('.postai-game-section .worlds-emblem-glint,#postAI-open-game.postai-game-launch::after{animation:none!important}'))
  assert.ok(page.includes('@keyframes ewOrbitClockwise{to{transform:rotate(360deg)}}'))
})
