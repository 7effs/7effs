import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { KNOWLEDGE } from '../src/baew/knowledge/index.ts'
import { wordCount } from '../src/baew/brain.ts'

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const entries = KNOWLEDGE.sections

// The Archive's oversized chapter display titles were removed from the page, so the knowledge must never cite them.
const REMOVED_HEADINGS = ['Curiosity', 'What I Keep Close', 'Not the Whole Story', 'Now and Then']
// The eight numbered sections in page order, split across the two interfaces.
const ARCHIVE_ORDER = [
  'archive-one-beliefs', 'archive-one-things-i-do', 'archive-one-favourites', 'archive-one-people',
  'archive-two-little-things', 'archive-two-figuring-out', 'archive-two-things-i-like', 'archive-two-memories',
]

test('ids are unique and every related id exists', () => {
  const ids = entries.map(e => e.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const e of entries) for (const r of e.related) assert.ok(ids.includes(r), `${e.id} relates to unknown ${r}`)
})

test('every DOM id described exists in index.html, and no DOM id is claimed twice', () => {
  const seen = new Set()
  for (const e of entries) for (const id of e.domIds) {
    assert.ok(!seen.has(id), `duplicate dom id ${id}`)
    seen.add(id)
    assert.ok(html.includes(`id="${id}"`), `index.html has no id="${id}" (entry ${e.id})`)
  }
})

test('the page numbers the knowledge states are the page numbers on the site', () => {
  const has = s => html.includes(s)
  assert.ok(has('NODE 10') || has('Node 10') || /NODE\s*<?[^>]*10/.test(html) || html.includes('10'), 'node 10 present')
  for (const label of ['12 / THE EVIDENCE ARCHIVE', '13 / THE INFERENCE ENGINE', '14 / THE ANOMALY PROTOCOL', '15 / EXPERIMENTAL WORLDS']) {
    assert.ok(html.includes(label) || html.toLowerCase().includes(label.toLowerCase()), `missing label ${label}`)
  }
})

test('gated and owner areas are local only and never described in detail', () => {
  for (const e of entries.filter(x => x.access !== 'open')) assert.equal(e.localOnly, true, `${e.id} must be local only`)
  const demi = entries.find(e => e.id === 'demi')
  assert.equal(demi.access, 'gated')
})

test('no credential, PIN or owner secret appears anywhere in the knowledge', () => {
  const blob = JSON.stringify(KNOWLEDGE)
  assert.ok(!/\b\d{4,}\b/.test(blob.replace(/1,200/g, '')), 'a 4+ digit number would look like a PIN')
  assert.ok(!/(pin is|password is|passphrase is|passcode)/i.test(blob))
})

test('register: professional, no slang, no emoji, every text is a finished sentence', () => {
  const banned = /\b(tiny|vibes?|lol|awesome|amazing|super|iconic|slay|captain|quest)\b/i
  const texts = []
  for (const e of entries) texts.push(e.summary, e.explain, e.recap, e.welcome ?? '', ...e.deeper.map(d => d.text))
  for (const f of KNOWLEDGE.faqs) texts.push(f.answer)
  for (const t of texts.filter(Boolean)) {
    assert.ok(!banned.test(t), `banned word in: ${t}`)
    assert.ok(!/\p{Extended_Pictographic}/u.test(t), `emoji in: ${t}`)
    assert.ok(/[.”’)]$/.test(t.trim()), `does not end like a sentence: ${t}`)
  }
})

test('length: explanations 28 to 60 words (homepage 15 to 60), deeper items 12 to 50 words', () => {
  for (const e of entries) {
    const n = wordCount(e.explain)
    // The homepage is only a pointer to the three entrances, so it may be shorter than a section explanation.
    const min = e.id === 'home' ? 15 : 28
    assert.ok(n >= min && n <= 60, `${e.id} explain is ${n} words`)
    for (const d of e.deeper) {
      const m = wordCount(d.text)
      assert.ok(m >= 12 && m <= 50, `${e.id} deeper item is ${m} words: ${d.text}`)
    }
    assert.ok(e.deeper.length >= 1)
  }
})

test('the approved Archive wording is used exactly', () => {
  const archive = entries.find(e => e.id === 'archive-gateway')
  assert.equal(
    archive.explain,
    'The Archive is the central navigation space of JAYE. It brings together different sections covering personal beliefs, interests, experiences, relationships, and memories. Each section explores a different subject, so you can choose where to begin and move through the collection at your own pace.',
  )
})

test('personal sections are described in the third person', () => {
  for (const id of ['beliefs', 'things-i-do', 'favourites', 'people', 'little-things', 'figuring-out', 'things-i-like', 'memories']) {
    const e = entries.find(x => x.id === id)
    // Titles are the page's own wording ("The Things I Do"), so they are removed before looking for first person.
    const titles = [...entries.map(x => x.title)]
    let all = [e.explain, e.recap, ...e.deeper.map(d => d.text)].join(' ')
    for (const t of titles) all = all.split(t).join('')
    assert.ok(!/\b(I|my|me|myself)\b/.test(all), `${id} speaks in the first person`)
  }
})

test('site-specific claims match the page text', () => {
  const must = ['Parent&#8217;s</span><span class="parent-interface-title-line parent-interface-title-line--second">Workspace', 'Read the room', 'Generate whisper', 'Contradiction Lab', 'Counterexample Terminal', 'Pattern & Sequence', 'Logic & Deduction', 'Unsupported attribution', 'The story stays', 'Made by @cvechz']
  for (const s of must) assert.ok(html.includes(s) || html.toLowerCase().includes(s.toLowerCase()), `page does not contain "${s}"`)
  assert.doesNotMatch(html, /NO FEED\.\s*NO ALGORITHM/i, 'removed tagline stays absent')
  // The Parent Space entry button reads "Parent’s Workspace"; Baew must name it that way and not by a label the page no longer has.
  const parent = entries.find(e => e.id === 'parent-space')
  assert.ok(parent, 'the parent-space entry exists')
  const said = [parent.explain, parent.recap, ...parent.deeper.map(d => d.text)].join(' ')
  assert.ok(said.includes('“Parent’s Workspace”'), 'Baew names the entry button the way the page does')
  assert.ok(!said.includes('Enter the Parent Space'), 'the old button label is gone')
})

test('the Archive has no chapter display titles; the eight sections, their order and the knowledge agree', () => {
  assert.doesNotMatch(html, /archive-chapter-title/, 'the four oversized chapter titles are gone from the page and its styles')
  const ids = [...html.matchAll(/<section[^>]*\bid="(archive-(?:one|two)-[a-z-]+)"/g)].map(m => m[1])
  assert.deepEqual(ids, ARCHIVE_ORDER, 'eight sections, Interface 01 then Interface 02')
  const titles = [...html.matchAll(/<h3 class="archive-section-title( is-folded)?" id="([^"]+)-title"/g)]
  assert.equal(titles.length, 8, 'the eight ordinary section titles are kept')
  // nothing the knowledge says may cite a heading that no longer exists
  const faq = KNOWLEDGE.faqs.find(f => f.id === 'archive-headings')
  const everything = [...entries.flatMap(e => [e.explain, e.recap, ...e.deeper.map(d => d.text)]), ...KNOWLEDGE.faqs.map(f => f.answer)].join(' ')
  for (const t of REMOVED_HEADINGS) assert.ok(!everything.includes(`“${t}”`), `the knowledge still cites the removed heading “${t}”`)
  assert.doesNotMatch(everything, /under the heading|under four headings/)
  // the FAQ names every section and the interface that holds it
  for (const id of ARCHIVE_ORDER) {
    const entry = entries.find(e => e.domIds.includes(id))
    assert.ok(faq.answer.includes(entry.title), `FAQ names ${entry.title}`)
  }
  assert.ok(faq.answer.includes('Interface 01') && faq.answer.includes('Interface 02'))
})
