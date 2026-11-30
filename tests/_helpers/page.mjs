// Shared helpers for the architecture guards (additive; no existing test uses this file).
//
// loadPage() returns the text of index.html with every external stylesheet that the page pulls in through
//   <link rel="stylesheet" href="/css/x.css" data-jaye-source="css/x.css">
// re-inlined, at the same position, as <style id="jaye-src-x">…</style>. The page does not have such a link yet, so today the result is
// byte-identical to index.html. New tests use it so that they can assert on the new files without caring whether a stylesheet is linked or
// inlined. Existing tests keep reading index.html directly and are not touched by this helper.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('../../', import.meta.url))

export const sha256 = (data) => createHash('sha256').update(data).digest('hex')
export const sha12 = (data) => sha256(data).slice(0, 12)

export const readPage = () => readFileSync(join(root, 'index.html'), 'utf8')

const SOURCE_LINK = /<link\b[^>]*\sdata-jaye-source="([^"]+)"[^>]*>/g

export function loadPage() {
  return readPage().replace(SOURCE_LINK, (_tag, src) => {
    const css = readFileSync(join(root, src), 'utf8')
    const id = 'jaye-src-' + src.replace(/^.*\//, '').replace(/\.css$/, '')
    return `<style id="${id}">${css}</style>`
  })
}

/** Every <style> and <script> element, in document order. Same expression the pins were generated with. */
export function blocks(html) {
  const out = []
  const re = /<(style|script)\b([^>]*)>([\s\S]*?)<\/\1>/g
  let m
  while ((m = re.exec(html))) {
    const [, tag, attrs, body] = m
    const src = /\ssrc="([^"]+)"/.exec(attrs)?.[1]
    const id = /\sid="([^"]+)"/.exec(attrs)?.[1]
    const key = src ? `script-src:${src}` : id ? `${tag}:${id}` : `${tag}:#${sha12(body)}`
    out.push({ tag, id: id ?? null, src: src ?? null, attrs: attrs.trim(), body: src ? '' : body, key, index: m.index })
  }
  return out
}

/** Comments and string literals removed, so brackets inside them cannot unbalance the count. */
export function stripCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/"(?:\\.|[^"\\\n])*"/g, '""')
    .replace(/'(?:\\.|[^'\\\n])*'/g, "''")
}

/** Bracket depth left over at the end of a block, and the lowest depth reached (below zero = a stray closer). */
export function cssBalance(css) {
  const s = stripCss(css)
  const depth = { paren: 0, brace: 0, bracket: 0 }
  const low = { paren: 0, brace: 0, bracket: 0 }
  const kind = { '(': ['paren', 1], ')': ['paren', -1], '{': ['brace', 1], '}': ['brace', -1], '[': ['bracket', 1], ']': ['bracket', -1] }
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (c === '\\') { i++; continue }
    const k = kind[c]
    if (!k) continue
    depth[k[0]] += k[1]
    if (depth[k[0]] < low[k[0]]) low[k[0]] = depth[k[0]]
  }
  return { ...depth, low, balanced: Object.values(depth).every((v) => v === 0) && Object.values(low).every((v) => v === 0) }
}

/** Declarations of a custom property family across every <style> block: [{ block, name, value }]. */
export function tokenDeclarations(styleBlocks, nameSource) {
  const re = new RegExp(`(${nameSource})\\s*:\\s*([^;}]+)`, 'g')
  const out = []
  for (const b of styleBlocks) {
    const css = b.body.replace(/\/\*[\s\S]*?\*\//g, '')
    let m
    while ((m = re.exec(css))) out.push({ block: b.id ?? b.key, name: m[1], value: m[2].trim() })
  }
  return out
}

/**
 * Placement rule for a stylesheet the page loads from a file: render-blocking <link rel="stylesheet" data-jaye-source>, after the last
 * <style> that precedes <main>, ahead of <main>, never async or print-only or switched on by script. Returns a list of violations.
 */
export function linkViolations(html) {
  const bad = []
  const main = html.indexOf('<main>')
  const styles = blocks(html).filter((b) => b.tag === 'style' && b.index < main)
  const lastStyleEnd = styles.length ? styles[styles.length - 1].index : -1
  const re = /<link\b[^>]*\sdata-jaye-source="([^"]+)"[^>]*>/g
  let m
  while ((m = re.exec(html))) {
    const tag = m[0]
    const name = m[1]
    if (!/\srel="stylesheet"/.test(tag)) bad.push(`${name}: not rel="stylesheet"`)
    if (/\s(media|onload|disabled|blocking)=/.test(tag)) bad.push(`${name}: media, onload, disabled or blocking attribute`)
    if (/\s(async|defer)(\s|>|=)/.test(tag)) bad.push(`${name}: async or defer`)
    if (main < 0 || m.index > main) bad.push(`${name}: after <main>`)
    if (m.index < lastStyleEnd) bad.push(`${name}: before the last page <style> that precedes <main> (cascade order)`)
  }
  return bad
}

/** One digest for every file below a directory (relative paths, sorted). */
export function treeDigest(dir) {
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]))
  const abs = join(root, dir)
  const lines = walk(abs).map((f) => relative(root, f).split('\\').join('/')).sort().map((f) => f + '\0' + sha256(readFileSync(join(root, f))))
  return { digest: sha256(lines.join('\n')).slice(0, 16), files: lines.length }
}
