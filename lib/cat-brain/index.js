// Cat's local brain. One entry point, planReply(), decides how each message is handled; api/chat.js only follows the plan.
// See README.md in this folder for the full picture.
//
// HANDOFF (first tier that can answer wins; "via" is the field returned to the page)
//
//   tier  via              who answers                     tokens   when
//   0     contact          api/chat.js (fixed reply)       0        the visitor asks how to reach the owner
//   1     local            intents.js                      0        small talk, identity, privacy, safety
//   2     local-lookup     lookup.js + knowledge.js        0        a plain question about the site (what, where, how, next, more, compare)
//   3     model            the model, grounded by facts    ~450+    everything else (opinion, story, open questions, anything not in knowledge.js)
//   4     local-fallback   fallbackReply()                 0        the model is down, busy, slow or empty: an answer from knowledge, else near matches, else what can still be asked
//
// Tier 4 always produces a reply, so a visitor never sees a bare error from the chat.

import { match } from "./intents.js";
import { answer, recall } from "./lookup.js";
import { pickFacts, nearby } from "./retrieve.js";
import { ENTRIES } from "./knowledge.js";
import { fallbackReply, groundingBlock, wantsPageContext, cleanReply, finish, MAX_REPLY_CHARS } from "./reply.js";
import { norm, HINGLISH } from "./text.js";
import { POOLS, pick } from "./voice.js";

export { groundingBlock, wantsPageContext, cleanReply, finish, MAX_REPLY_CHARS, pickFacts };

const ANAPHORA = /\b(it|this|that|there|its)\b/;

const tidy = history => (Array.isArray(history) ? history : [])
  .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
  .slice(-16);

/** "Do you mean A or B?" was the last thing said, and the visitor answered with "first", "the second one" or "yes". */
function answerChoice(text, hist) {
  const last = [...hist].reverse().find(m => m.role === "assistant");
  const m = last && /^Do you mean (.+?) or (.+?)\?$/.exec(last.content.trim());
  if (!m) return null;
  const n = norm(text);
  const which = /^(?:the )?(?:first|1st|former|1|one)(?: one)?$/.test(n) ? m[1] : /^(?:the )?(?:second|2nd|latter|2|two)(?: one)?$/.test(n) ? m[2] : null;
  const e = which && ENTRIES.find(x => x.title === which);
  if (e) return { via: "local-lookup", intent: "lookup:choice", reply: finish(e.text), facts: [e] };
  if (/^(yes|yeah|yep|haan|ha|ok|okay|sure)$/.test(n)) {
    return { via: "local", intent: "choice-prompt", reply: finish(pick(HINGLISH.test(n) ? POOLS.chooseHi : POOLS.chooseEn, text)), facts: [] };
  }
  return null;
}

/**
 * planReply(text, { history }) -> { via, intent, reply, facts }
 *   via "local" / "local-lookup": `reply` is the answer, send it.
 *   via "model":                  `reply` is null; ask the model, with `facts` as grounding.
 * `history` is the earlier messages [{ role, content }], not including `text`.
 */
export function planReply(text, { history = [] } = {}) {
  const hist = tidy(history);
  const turns = hist.filter(m => m.role === "assistant").length;

  const choice = answerChoice(text, hist);
  if (choice) return choice;

  const greeted = hist.some(m => m.role === "user" && match(m.content)?.intent === "greeting");
  const jayeCtx = hist.slice(-3).some(m => /\b(jaye|owner|creator)\b/i.test(m.content));
  const small = match(text, { turns, greeted, jayeCtx });
  if (small) return { via: "local", intent: small.intent, reply: finish(small.reply), facts: [] };

  const hit = answer(text, hist);
  if (hit) return { via: "local-lookup", intent: hit.intent, reply: finish(hit.reply), facts: hit.entry ? [hit.entry] : [] };

  let facts = pickFacts(text, 2);
  if (!facts.length && ANAPHORA.test(norm(text))) {
    const topic = recall(hist).topic;
    if (topic) facts = [topic];
  }
  return { via: "model", intent: "model", reply: null, facts };
}

/** Tier 4. Always returns a reply. `reason` is "down", "busy" or "slow". */
export function fallback(text, { history = [], reason = "down" } = {}) {
  const hist = tidy(history);
  let facts = pickFacts(text, 1);
  if (!facts.length && ANAPHORA.test(norm(text))) {
    const topic = recall(hist).topic;
    if (topic) facts = [topic];
  }
  return fallbackReply(text, facts, { reason, suggestions: facts.length ? [] : nearby(text, 3) });
}
