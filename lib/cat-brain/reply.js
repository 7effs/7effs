// Everything that touches the text of a reply: cleaning model output, building the grounding block, and the tier-4 fallback.

import { norm, HINGLISH, DEVANAGARI } from "./text.js";

export const MAX_REPLY_CHARS = 1200;

/* ───────────────────────────── finishing ───────────────────────────── */

/** Cat's replies do not end with a full stop. A question mark stays, and so does an ellipsis. */
export function finish(text) {
  return String(text ?? "").replace(/\s+$/u, "").replace(/(?<![.…])[.।]$/u, "");
}

// Filler openers a model adds out of habit ("Sure, ...", "Well, ..."). Only removed when real text follows.
const OPENER = /^(?:sure|certainly|of course|absolutely|great question|good question|well|okay|alright)[,!.:]\s+(?=\S)/i;
const stripOpener = s => {
  const t = s.replace(OPENER, "");
  return t === s ? s : t.charAt(0).toUpperCase() + t.slice(1);
};

/* ───────────────────────────── grounding ───────────────────────────── */

/** Compact, verified facts for the model. Each one is the entry text; privacy-sensitive entries are never added here. */
export function groundingBlock(facts) {
  if (!Array.isArray(facts) || !facts.length) return "";
  const lines = facts.map(f => `- ${f.title}${f.node ? ` (node ${f.node})` : ""}: ${f.text}`);
  return `[SITE FACTS — verified about this site; use only if relevant, add nothing beyond them]\n${lines.join("\n")}\n[END SITE FACTS]`;
}

/** The page excerpt costs ~500 tokens per message, so only send it when the visitor is actually talking about the page or story. */
export function wantsPageContext(text, style = "balanced") {
  if (["storyteller", "detective", "poetic"].includes(style)) return true;
  return /\b(page|site|story|room|atmosphere|mystery|mysterious|clue|clues|omen|scene|theory|section|chapter|archive|node|demi|memory|glimpse|impossible|anomaly|parent space|whisper|continue)\b/i.test(String(text || ""));
}

const LEAD = {
  down: ["I can’t reach my main response system right now.", "Abhi main apne main response system tak nahi pahunch pa raha."],
  busy: ["My main response system is busy right now.", "Abhi mera main response system busy hai."],
  slow: ["My main response system is slow to answer right now.", "Abhi mera main response system der laga raha hai."]
};
const OFFER = [
  "I can still answer questions about the site, such as the Archive, the Evidence Archive, the Anomaly Protocol, The Impossible or Glimpse.",
  "Site ke baare me abhi bhi pooch sakte ho, jaise Archive, Evidence Archive, Anomaly Protocol, The Impossible ya Glimpse."
];

/**
 * Tier 4: the model could not answer (down, busy, slow, empty, no key). This ALWAYS returns a reply, so a visitor is never left with a bare
 * error: the best matching entry if there is one, else near matches to choose from, else a short note on what can still be asked.
 *   opts.reason       "down" | "busy" | "slow"
 *   opts.suggestions  entries that nearly matched
 */
export function fallbackReply(text, facts, { reason = "down", suggestions = [] } = {}) {
  const t = norm(text);
  const hi = HINGLISH.test(t) || DEVANAGARI.test(String(text ?? "")) ? 1 : 0;
  const lead = (LEAD[reason] || LEAD.down)[hi];
  const fact = Array.isArray(facts) ? facts[0] : null;
  if (fact) return finish(`${lead} ${hi ? "Is baare me meri jaankari:" : "What I have on that:"} ${fact.text}`);
  const names = (suggestions || []).slice(0, 3).map(s => s.title);
  if (names.length) {
    const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} ${hi ? "ya" : "or"} ${names.at(-1)}` : names[0];
    return `${lead} ${hi ? `Kya tumhara matlab ${list} tha?` : `Did you mean ${list}?`}`;
  }
  return finish(`${lead} ${OFFER[hi]}`);
}

/* ───────────────────────────── reply cleaning ───────────────────────────── */

function cleanLine(line) {
  const t = line.trim();
  if (/^(?:[-*_=]\s*){3,}$/.test(t)) return null;
  if (/\|/.test(t) && /^\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)*\|?$/.test(t)) return null;
  if (/^\|.*\|$/.test(t)) return t.slice(1, -1).split("|").map(c => c.trim()).filter(Boolean).join(" · ");
  return line.replace(/^\s{0,3}#{1,6}\s+/, "").replace(/^\s{0,3}>\s?/, "").replace(/^(\s*)[-*+]\s+/, "$1• ").replace(/\s+$/, "");
}

function trimToSentence(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "), cut.lastIndexOf("\n"), cut.endsWith(".") ? max - 1 : -1);
  if (end > max * 0.55) return cut.slice(0, end + 1).trim();
  const sp = cut.lastIndexOf(" ");
  return `${cut.slice(0, sp > 0 ? sp : max).trim()}…`;
}

/** Model markdown → plain chat text the page can show as is. */
export function cleanReply(raw, max = MAX_REPLY_CHARS) {
  let s = String(raw ?? "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/<\/?(?:think|thinking|analysis|final)>/gi, "")
    .replace(/\r\n?/g, "\n").replace(/ /g, " ")
    .replace(/^[ \t]*(?:`{3,}|~{3,})[^\n]*$/gm, "");
  s = s.split("\n").map(cleanLine).filter(l => l !== null).join("\n");
  s = s.replace(/\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g, "$1 ($2)")
    .replace(/\*\*(.+?)\*\*|__(.+?)__/g, (_m, a, b) => a ?? b)
    .replace(/(^|[\s(“"])\*(?!\s)([^*\n]+?)(?<!\s)\*(?=$|[\s).,!?:;”"])/g, "$1$2")
    .replace(/~~(.+?)~~/g, "$1")
    .replace(/`([^`\n]+)`/g, "$1")
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return finish(trimToSentence(stripOpener(s), max));
}
