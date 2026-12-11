# Cat's local brain

The model is Cat's main brain. This folder is the secondary one: it answers what does not need a model, grounds the model when it is needed, and takes over when the model cannot answer. It is plain JavaScript with no dependencies, and it costs no tokens.

`api/chat.js` stays small. It calls `planReply()` once and follows the plan.

## How a message is handled

| tier | `via` | answered by | tokens | when |
| --- | --- | --- | --- | --- |
| 0 | `contact` | `api/chat.js` | 0 | the visitor asks how to reach the owner |
| 1 | `local` | `intents.js` | 0 | small talk, identity, privacy, secrets, safety |
| 2 | `local-lookup` | `lookup.js` + `knowledge.js` | 0 | a plain question about the site: what, where, how, what is in it, what comes next, the difference, more |
| 3 | `model` | the model, grounded by `facts` | model | everything else: opinion, story, open questions, anything not in `knowledge.js` |
| 4 | `local-fallback` | `fallback()` | 0 | the model is down, busy, slow or empty |

Tier 4 always produces a reply. With a matching entry it answers from it, with near matches it asks "Did you mean", and otherwise it says what can still be asked.

## Modules

| file | job |
| --- | --- |
| `index.js` | the entry points `planReply()` and `fallback()`, and the handoff table |
| `intents.js` | ordered rules for greetings, how are you, thanks, bye, identity, who made you, AI questions, Jaye and privacy, secrets and injection, care for someone in distress |
| `lookup.js` | question kinds (define, where, how, contents, next, previous, compare, list, tour, more), follow-ups through the history, "Do you mean A or B" |
| `retrieve.js` | finds the entry for a message: phrases, keywords, typos, node numbers, a confidence score |
| `knowledge.js` | what Cat knows about the site, one entry per topic, plus the page order |
| `voice.js` | every fixed line Cat says, in English, Hinglish and Devanagari |
| `reply.js` | cleaning model output, the grounding block, the fallback text, `finish()` |
| `text.js` | normalising, stemming, language hints, edit distance |

## Rules that hold everywhere

- Replies are short. A definition is one or two sentences, a follow-up is one line.
- No reply ends with a full stop. A question mark stays.
- Plain and mature: no jokes, no exclamation marks, no emoji, no sentimental lines from the site.
- Greeting is `Hi, Cat is here`.
- Nothing private. No details about Jaye, no passphrase, nothing about what is inside the memory channel.
- Cat is an AI character made by Jaye. It never names the model or provider.
- The brain shares nothing with Baew (`src/baew`). Both describe the same page and each keeps its own copy.

## Adding knowledge

Add an entry to `ENTRIES` in `knowledge.js` and list it in `ORDER` if it has a place on the page. Keep `text` to one or two sentences (220 characters at most), and each follow-up in `more` to one short line. Use `aliases` for other phrases a visitor would type, and `keys` only for distinctive words, because a generic word such as "game" would pull the entry into unrelated questions. Give the entry at least two `ask` questions; the tests check that each one finds the entry.

## Adding a small-talk intent

Add a pattern to `RE` in `intents.js`, a rule to `RULES` (order matters, the first match answers), and a pool in `voice.js`. Add a line for it to the golden table in `tests/cat-brain.test.mjs`.

## Tests

`node --test tests/cat-brain.test.mjs` covers the knowledge (shape, privacy, tone), retrieval, a golden table of questions for tiers 1 and 2, follow-ups, the length and full-stop rules, the fallback, and the endpoint with a mocked model.
