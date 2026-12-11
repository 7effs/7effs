// Answering questions about the site from knowledge.js, with no model: what is it, where is it, how do I use it, what is in it,
// what comes next, what is the difference, "tell me more", and follow-ups like "where is it" that refer to the previous topic.
//
// Anything that is opinion, history, cause or anything the entries do not state is NOT answered here (null = hand over to the model).

import { ENTRIES } from "./knowledge.js";
import { search, entry, neighbours, archiveSections } from "./retrieve.js";
import { norm, words, stem, HINGLISH } from "./text.js";

const mid = title => title.replace(/^The /, "the ");
const firstSentence = t => (t.match(/^.*?[.!?](?=\s|$)/)?.[0] || t);
/** The entry text without its leading "Node 12." / "Section 05." label, cut to the first sentence. */
const brief = e => firstSentence(e.text.replace(/^(?:Section|Node) \d+\.\s+/, ""));
/** "section 05" for the Archive's numbered sections, "node 12" for everything else that has a number. */
const label = e => (/^\d+$/.test(e.node || "") ? `${e.group === "archive" ? "section" : "node"} ${e.node}` : null);
const ofKind = (e, k) => (e.more || []).filter(m => m.k === k).map(m => m.t);

/* ───────────────────────────── what was already said ───────────────────────────── */

// Local answers are written word for word from the entries, so a later turn can recognise them in the history.
const prefix = s => norm(s).slice(0, 60);
const SNIPPETS = new Map();
for (const e of ENTRIES) {
  SNIPPETS.set(prefix(e.text), { id: e.id, idx: -1 });
  if (e.hi) SNIPPETS.set(prefix(e.hi), { id: e.id, idx: -1 });
  (e.more || []).forEach((m, i) => SNIPPETS.set(prefix(m.t), { id: e.id, idx: i }));
}

/**
 * From the earlier messages: the topic being discussed (the last user message that named an entry) and which parts of
 * each entry the assistant has already said.
 */
export function recall(history) {
  const list = Array.isArray(history) ? history : [];
  let topic = null;
  for (let i = list.length - 1; i >= 0 && !topic; i--) {
    const m = list[i];
    if (m?.role === "user") {
      const hit = pickEntry(String(m.content || ""));
      if (hit && !hit.ambiguous) topic = hit.entry;
    } else if (m?.role === "assistant") {
      topic = assistantTopic(String(m.content || ""));
    }
  }
  const shown = new Map(); // id -> Set(idx)  (-1 = the main text)
  for (const m of list) {
    if (m?.role !== "assistant") continue;
    const s = SNIPPETS.get(prefix(String(m.content || "")));
    if (!s) continue;
    if (!shown.has(s.id)) shown.set(s.id, new Set());
    shown.get(s.id).add(s.idx);
  }
  return { topic, shown };
}

const byTitle = title => ENTRIES.find(e => e.title === title || mid(e.title) === title) || null;

/** The entry an earlier assistant reply was about: a text or follow-up of an entry, "After X comes Y", or "<Title> is node …". */
function assistantTopic(content) {
  const s = SNIPPETS.get(prefix(content));
  if (s) return entry(s.id);
  const next = /^(?:After|Before) .+? comes (.+?)(?: \(|\.)/.exec(content);
  if (next) return byTitle(next[1]);
  const where = /^(.+?) (?:is|covers) (?:node|on the page)/.exec(content);
  return where ? byTitle(where[1]) : null;
}

/* ───────────────────────────── understanding the question ───────────────────────────── */

const RE = {
  list: /\b(list (?:of |all )?(?:the )?(?:sections?|pages?|nodes?|features?|systems?)|all (?:the )?(?:sections?|nodes?|features?|systems?)|every section|what sections?|which sections?|how many (?:sections?|nodes?|pages?|parts?|features?)|kitne sections?|what (?:features|systems|nodes) (?:are there|does|do)|what(?: is|s)? on (?:this|the) (?:site|page|website)|what(?: is|s)? there on (?:this|the) (?:site|page|website)|what can i (?:see|find|explore) (?:here|on this site|on this page|on the site))\b/,
  tour: /\b(tour|walk me through|show me around|where (?:should|do) i (?:start|begin)|where to start|what should i (?:see|visit|try|read|open) first|start here|kahan se shuru|kaha se start|guide me)\b/,
  compare: /\b(difference between|differences between|compare|versus|vs|diff between|kya farak|farak)\b/,
  more: /\b(tell me more|more detail|more details|more about (?:it|this|that)|go on|keep going|elaborate|expand on (?:it|this|that)|explain (?:it )?more|in more detail|anything more|aur batao|aur bata|aage batao|thoda aur)\b/,
  next: /\b(what(?: is|s)? next|what comes next|what comes after|what follows|next section|section after|aage kya|uske baad kya)\b/,
  prev: /\b(what(?: is|s)? before|what comes before|previous section|section before|pehle kya)\b/,
  where: /\b(where (?:is|are|can i find|do i find|will i find|would i find|to find|do i see|do i read|do i go)|kahan hai|kaha hai|kahan milega|kaha milega|which node|what node|which section|what section|what number)\b/,
  contents: /\b(what(?: is|s)? (?:in|inside|included in)|what does \w+ (?:contain|include|have|cover|show)|contents? of|what can i (?:do|see|find) (?:in|on)|isme kya|usme kya|what is covered in)\b/,
  how: /\b(how (?:do|can|does|to|would|should|will) |how it works|kaise (?:use|khele|khelte|khelu|kare|karu|karte|kholu|khule|khulta|hota|chalta|kaam)|use kaise)/
};
const BARE_MORE = /^(more|and|continue|go on|then what|what else|aur|aur kuch|aage|elaborate|details?)$/;
const ANAPHORA = /\b(it|this|that|there|here|its|isme|usme|iska|uska|isko|usko|ye|yeh|woh|wo)\b/;
const DEFINE = /\b(what|who|tell|explain|describe|define|about|meaning|kya|batao|bata|bataiye|samjhao)\b/;
// Opinion, cause, authorship, time, cost: the entries do not state these, so the model answers.
// Words that only ask the question. Anything else the message says about an entry must be something the entry itself talks about.
const ASK = new Set(["what", "whats", "who", "is", "are", "the", "a", "an", "of", "tell", "me", "about", "explain", "describe", "define", "please", "pls", "do", "does", "doe", "you", "can", "could", "kya", "hai", "hain", "batao", "bata", "bataiye", "samjhao", "ye", "yeh", "ke", "baare", "bare", "me", "mein", "section", "page", "node", "thing", "part", "mean", "means", "meaning", "it", "this", "that", "its", "there", "here", "and", "more", "on", "in", "to", "for", "i", "cat", "hey", "hi", "ok", "so", "and"]);
const knownWords = new Map(); // entry id -> Set of stemmed words the entry says
function known(e) {
  if (!knownWords.has(e.id)) knownWords.set(e.id, new Set(words(norm([e.title, e.text, e.hi || "", ...(e.more || []).map(m => m.t)].join(" "))).map(stem)));
  return knownWords.get(e.id);
}
const BLOCK = /\b(you think|your opinion|your favou?rite|do you (?:like|love|hate|prefer)|better|best|worst|why|when|should|recommend|worth|scary|creepy|boring|safe|real|true|fake|who (?:made|created|wrote|built|designed|owns)|how long|how much|cost|price|free)\b/;

function kindOf(n) {
  if (BARE_MORE.test(n)) return "more";
  for (const k of ["list", "tour", "compare", "more", "next", "prev", "where", "contents", "how"]) if (RE[k].test(n)) return k;
  return "define";
}

/** Best entry for the text, ignoring grounding-only entries. { entry, strong, margin, ambiguous } or null. */
function pickEntry(text) {
  const r = search(text, { max: 4 }).filter(x => x.entry.lookup !== false);
  const top = r[0];
  if (!top || (!top.strong && top.score < 4)) return null;
  const next = r[1];
  const margin = top.score - (next?.score || 0);
  return { entry: top.entry, strong: top.strong, score: top.score, covered: top.covered, margin, ambiguous: !!(next && next.strong && top.strong && margin < 2), second: next?.entry || null, all: r };
}

/* ───────────────────────────── composing the answers ───────────────────────────── */

function sequence(e) { return [{ idx: -1, t: e.text }, ...(e.more || []).map((m, i) => ({ idx: i, t: m.t }))]; }

function answerMore(e, shown) {
  const seen = shown.get(e.id) || new Set();
  const next = sequence(e).find(s => !seen.has(s.idx));
  if (next) return next.t;
  const follow = (e.related || []).map(entry).filter(Boolean)[0];
  return `That is all I have on ${mid(e.title)}.${follow ? ` Next you could ask about ${follow.title}.` : ""}`;
}

function answerWhere(e) {
  const nb = neighbours(e.id);
  if (!nb) return null;
  const head = label(e) ? `${e.title} is ${label(e)}.` : e.node ? `${e.title} covers nodes ${e.node.replace(" to ", " and ")}.` : `${e.title} is on the page.`;
  const pos = !nb.prev ? "It is the first thing on the page."
    : !nb.next ? `It is the last thing on the page, after ${mid(nb.prev.title)}.`
    : `It comes after ${mid(nb.prev.title)} and before ${mid(nb.next.title)}.`;
  return `${head} ${pos}`;
}

function answerNeighbour(e, dir) {
  const nb = neighbours(e.id);
  if (!nb) return null;
  const other = dir === "next" ? nb.next : nb.prev;
  if (!other) return dir === "next" ? `${e.title} is the last thing on the page.` : `${e.title} is the first thing on the page.`;
  const tag = label(other) ? ` (${label(other)})` : "";
  return `${dir === "next" ? "After" : "Before"} ${mid(e.title)} comes ${other.title}${tag}.`;
}

const sectionList = () => archiveSections().map(s => s.title);
const joinAnd = a => (a.length > 1 ? `${a.slice(0, -1).join(", ")} and ${a.at(-1)}` : a[0] || "");

function answerList(n) {
  const s = sectionList();
  if (/how many|kitne/.test(n)) return `The Archive has ${s.length} numbered sections, 02 to 09. The memory channel, After the Memory and the interactive systems come after them.`;
  return `The Archive’s numbered sections are ${joinAnd(s)}. After them come the memory channel, the Cat chat, Parent Space, the Anomaly Protocol, The Impossible and Glimpse.`;
}

const TOUR = [
  "A good order: the Archive for the written sections, then the Cat chat, Parent Space for the case files, and the Anomaly Protocol and The Impossible for puzzles. Glimpse is a short listening room at the end.",
  "Ek achha order: pehle Archive ke written sections, phir Cat chat, Parent Space ke case files, aur puzzles ke liye Anomaly Protocol aur The Impossible. Glimpse end me ek chhota listening room hai."
];

/* ───────────────────────────── entry point ───────────────────────────── */

/**
 * answer(text, history) -> { intent, reply, entry } or null.
 * `history` is the earlier messages [{ role, content }], not including `text`.
 */
export function answer(text, history = []) {
  const n = norm(text);
  const toks = words(n);
  if (!toks.length || toks.length > 12) return null;
  const hi = HINGLISH.test(n);
  const mem = recall(history);
  const kind = kindOf(n);
  const blocked = BLOCK.test(n);

  if (kind === "tour") return { intent: "lookup:tour", reply: TOUR[hi ? 1 : 0], entry: null };
  if (kind === "list" && !blocked) return { intent: "lookup:list", reply: answerList(n), entry: null };

  const hit = pickEntry(text);
  let e = hit?.entry || null;

  if (kind === "compare") {
    const two = (hit?.all || []).filter(x => x.strong).slice(0, 2);
    if (two.length < 2) return null;
    return { intent: "lookup:compare", reply: two.map(x => `${x.entry.title}: ${brief(x.entry)}`).join(" "), entry: two[0].entry };
  }

  if (hit?.ambiguous && kind !== "more") {
    return { intent: "lookup:ambiguous", reply: `Do you mean ${hit.entry.title} or ${hit.second.title}?`, entry: null };
  }

  // Follow-ups with no topic of their own: "where is it", "what comes next", "tell me more".
  if (!e && mem.topic && !blocked && (kind !== "define" || (ANAPHORA.test(n) && DEFINE.test(n) && toks.length <= 6))) e = mem.topic;
  if (!e || blocked) return null;

  // A plain definition (or "what is in it") is only answered when the message says nothing the entry itself does not talk about,
  // so "what is the mystery of this page" and "glimpse is nice" are left to the model.
  if (kind === "define" || kind === "contents") {
    const covered = hit?.entry === e ? hit.covered : new Set();
    const rest = toks.filter((w, i) => !covered.has(i) && !ASK.has(w));
    if (rest.some(w => !known(e).has(stem(w)))) return null;
    if (kind === "define" && !DEFINE.test(n) && toks.length > 4 && rest.length) return null;
  }

  // A follow-up item can claim a question by its words ("what games does jaye play" gets the games list).
  const stems = toks.map(stem);
  const targeted = (e.more || []).find(m => m.on?.some(w => stems.includes(w)));
  let reply = null;
  switch (kind) {
    case "more": reply = answerMore(e, mem.shown); break;
    case "where": reply = answerWhere(e); break;
    case "next": reply = answerNeighbour(e, "next"); break;
    case "prev": reply = answerNeighbour(e, "prev"); break;
    case "how": reply = ofKind(e, "how")[0] || e.text; break;
    case "contents": reply = targeted?.t || e.text; break;
    default: reply = targeted?.t || (hi && e.hi ? e.hi : e.text);
  }
  if (!reply) reply = e.text;
  return { intent: `lookup:${kind}`, reply, entry: e };
}
