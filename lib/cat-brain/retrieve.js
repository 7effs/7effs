// Finding the right entry for a message: phrase and keyword matching with typo tolerance, node numbers, and a confidence signal.
// No model, no network. Pure functions over knowledge.js.

import { ENTRIES, ORDER } from "./knowledge.js";
import { norm, words, stem, editDistance } from "./text.js";

export { ORDER };

const BY_ID = new Map(ENTRIES.map(e => [e.id, e]));
export const entry = id => BY_ID.get(id) || null;

/* ───────────────────────────── index ───────────────────────────── */

const SYN = { password: "passphrase", passcode: "passphrase", favorite: "favourite", color: "colour", organized: "organised", organize: "organise" };
const STOP = new Set(["the", "a", "an", "of", "to", "and", "is", "are", "in", "on", "at", "for", "thi"]);
const canon = w => SYN[w] || w;
const tokens = text => words(norm(text)).map(w => canon(stem(w)));
const content = toks => Math.max(1, toks.filter(t => !STOP.has(t)).length);

const PHRASES = [];          // { id, tokens, title }
const WORD_IDS = new Map();  // single-word key -> Set(entry ids)

for (const e of ENTRIES) {
  const seen = new Set();
  const addPhrase = (str, title = false) => {
    const t = tokens(str);
    if (!t.length) return;
    const k = t.join(" ");
    if (seen.has(k)) return;
    seen.add(k);
    PHRASES.push({ id: e.id, tokens: t, title });
    if (t[0] === "the" && t.length > 2) addPhrase(t.slice(1).join(" "), title);
  };
  if (e.matchTitle !== false) addPhrase(e.title, true);
  for (const a of e.aliases || []) addPhrase(a);
  for (const key of e.keys || []) {
    const t = tokens(key);
    if (t.length > 1) addPhrase(key);
    else if (t.length === 1) {
      if (!WORD_IDS.has(t[0])) WORD_IDS.set(t[0], new Set());
      WORD_IDS.get(t[0]).add(e.id);
    }
  }
}
const IDF = new Map([...WORD_IDS].map(([w, ids]) => [w, Math.log(1 + ENTRIES.length / ids.size)]));

// Node numbers: "node 12", "section 05", "02" -> the entry that carries that number.
const NODE_ID = new Map();
for (const e of ENTRIES) if (/^\d+$/.test(e.node || "")) NODE_ID.set(Number(e.node), e.id);
const WORD_NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15 };
const NUM_RE = /(?:\b(?:node|nodes|section|sections|number|no|num|part|chapter)\b\.?\s*#?|#)\s*0?(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen)\b/g;
const ZERO_RE = /\b0([1-9])\b/g;
const NODE_WORDS = new Set(["node", "section", "number", "no", "num", "part", "chapter"]);
const PARENT_RE = /\b12\s*(?:to|and|&|-|,)\s*13\b/;

/* ───────────────────────────── matching ───────────────────────────── */

const fuzzyLimit = w => (w.length >= 10 ? 2 : w.length >= 5 ? 1 : 0);

function tokenQuality(q, p) {
  if (q === p) return 1;
  const lim = Math.min(fuzzyLimit(q), fuzzyLimit(p));
  return lim && editDistance(q, p, lim) <= lim ? 0.8 : 0;
}

function matchPhrase(qt, pt) {
  let best = null;
  for (let i = 0; i + pt.length <= qt.length; i++) {
    let quality = 1;
    for (let j = 0; j < pt.length && quality; j++) quality = Math.min(quality, tokenQuality(qt[i + j], pt[j]));
    if (quality && (!best || quality > best.quality)) best = { start: i, quality };
  }
  return best;
}

/**
 * Entries that match the text, best first: [{ entry, score, strong, covered }].
 * `strong` means a title, alias, multi-word key or node number matched (not only a single keyword).
 * `covered` is the set of word positions in the message that this entry accounts for.
 */
export function search(text, { max = 4 } = {}) {
  const raw = String(text ?? "").toLowerCase();
  const qt = tokens(raw);
  if (!qt.length) return [];
  const acc = new Map();
  const bump = (id, score, strong, idx = []) => {
    const a = acc.get(id) || { score: 0, strong: false, covered: new Set() };
    a.score += score; a.strong = a.strong || strong;
    idx.forEach(i => a.covered.add(i));
    acc.set(id, a);
  };

  // 1. Phrases, longest and best first; a token can only belong to one accepted phrase.
  const hits = [];
  for (const p of PHRASES) {
    const m = matchPhrase(qt, p.tokens);
    if (m) hits.push({ id: p.id, start: m.start, len: p.tokens.length, score: (4 + 3 * content(p.tokens) + (p.title ? 2 : 0)) * m.quality });
  }
  hits.sort((a, b) => b.score - a.score || b.len - a.len);
  const covered = new Set();
  for (const h of hits) {
    const span = Array.from({ length: h.len }, (_, i) => h.start + i);
    if (span.some(i => covered.has(i))) continue;
    span.forEach(i => covered.add(i));
    bump(h.id, h.score, true, span);
  }

  // 2. Single keywords on the tokens no phrase used. Exact first, then typos.
  const used = new Set();
  qt.forEach((w, i) => {
    if (covered.has(i)) return;
    let ids = WORD_IDS.get(w), q = 1;
    if (!ids && fuzzyLimit(w)) {
      for (const [k, set] of WORD_IDS) if (tokenQuality(w, k) && !STOP.has(k)) { ids = set; q = 0.7; w = k; break; }
    }
    if (!ids) return;
    for (const id of ids) {
      const key = `${id}:${w}`;
      if (used.has(key)) continue;
      used.add(key);
      bump(id, (3 + (IDF.get(w) || 0)) * q, false, [i]);
    }
  });

  // 3. Numbers: "node 12", "section 05", "02", "12 to 13".
  const nums = new Set();
  for (const m of raw.matchAll(NUM_RE)) nums.add(WORD_NUM[m[1]] ?? Number(m[1]));
  for (const m of raw.matchAll(ZERO_RE)) nums.add(Number(m[1]));
  const numIdx = qt.flatMap((w, i) => (/^\d+$/.test(w) || WORD_NUM[w] || NODE_WORDS.has(w) ? [i] : []));
  for (const n of nums) if (NODE_ID.has(n)) bump(NODE_ID.get(n), 14, true, numIdx);
  if (PARENT_RE.test(raw)) bump("parent-space", 14, true, numIdx);

  return [...acc]
    .map(([id, a]) => ({ entry: BY_ID.get(id), score: a.score, strong: a.strong, covered: a.covered }))
    .sort((a, b) => b.score - a.score)
    .slice(0, max);
}

/** The single best entry with a confidence margin over the runner-up, or null. */
export function best(text) {
  const r = search(text, { max: 3 });
  if (!r.length) return null;
  return { ...r[0], margin: r[0].score - (r[1]?.score || 0), runnerUp: r[1] || null, all: r };
}

/** Entries worth handing the model as facts (cheap, deterministic). */
export function pickFacts(text, max = 2) {
  const r = search(text, { max: 4 });
  const top = r[0]?.score || 0;
  if (top < 5.5) return [];
  return r.filter(x => x.score >= Math.max(5.5, top * 0.5)).slice(0, max).map(x => x.entry);
}

/** Near matches for "did you mean": anything that scored at all, plus entries sharing a title word of four letters or more. */
export function nearby(text, max = 3) {
  const out = search(text, { max }).map(r => r.entry);
  if (out.length >= max) return out;
  const qt = new Set(tokens(text).filter(w => w.length >= 4 && !STOP.has(w)));
  for (const e of ENTRIES) {
    if (out.length >= max) break;
    if (out.includes(e) || e.lookup === false) continue;
    if (tokens(e.title).some(w => qt.has(w))) out.push(e);
  }
  return out;
}

/* ───────────────────────────── order ───────────────────────────── */

export function neighbours(id) {
  const i = ORDER.indexOf(id);
  if (i < 0) return null;
  return { index: i, prev: i > 0 ? BY_ID.get(ORDER[i - 1]) : null, next: i < ORDER.length - 1 ? BY_ID.get(ORDER[i + 1]) : null };
}

/** Titles of the numbered sections of the Archive, in page order. */
export const archiveSections = () => ORDER.map(id => BY_ID.get(id)).filter(e => e.group === "archive");
