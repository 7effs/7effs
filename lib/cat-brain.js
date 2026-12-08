/*
 * CAT BRAIN — the local, offline part of Cat AI.
 *
 * WHY THIS FILE EXISTS
 * api/chat.js used to carry every rule, greeting and bit of site knowledge inside the prompt it sends to the
 * model, which costs tokens on every single message and made Cat answer small talk badly ("Well, Jaye's Cat
 * says hi", "I'm Jaye's son"). This module moves that work out of the prompt:
 *
 *   1. routeLocal()  answers greetings, thanks, "who are you", "who is Jaye", the relationship / privacy /
 *                    "which AI are you" questions and prompt-injection attempts on the server, instantly,
 *                    with ZERO model tokens. Anything else returns null and goes to the model as usual.
 *   2. pickFacts()   finds the 0–2 facts below that match the question, so the model gets ~100 tokens of
 *                    verified site knowledge instead of the whole page (and never has to guess).
 *   3. cleanReply()  turns the model's markdown into plain chat text (no **, #, tables, code fences).
 *   4. wantsPageContext() decides whether the page excerpt is worth sending at all.
 *
 * HANDOFF — who answers, in this order (api/chat.js runs it; `via` in the JSON tells which one did):
 *   0. contact questions        api/chat.js            fixed contact reply                          via: (none)
 *   1. routeLocal()             this file, intents     greeting, identity, Jaye, privacy, site      via: "local"        0 tokens
 *   2. lookupLocal()            this file, FACTS       "what is <section>" style questions          via: "local-lookup" 0 tokens
 *   3. the model                Groq                   everything else, + 0-2 FACTS (+ page text    via: "model"        ~450 + ~100 tokens
 *                                                      only if the question is about the page)
 *   4. fallbackReply()          this file, FACTS       the model is down / busy / empty / no key:   via: "local-fallback" 0 tokens
 *                                                      answer from the matching FACTS instead of an error; with no match the
 *                                                      old honest error is returned.
 *   A tier only answers when it is sure; otherwise it hands the question to the next one unchanged.
 *
 * HOW TO EDIT
 * - Site knowledge lives in FACTS below. One entry per topic: `keys` are the words/phrases a visitor might use
 *   (lower case; a key with a space is matched as a phrase), `text` is the neutral, verified fact.
 * - Spoken answers live in the POOLS object. Each pool is an array; one entry is picked per reply.
 * - Facts are copied by hand from what the page shows. Never add private details about Jaye, passphrases,
 *   keys or what is behind the memory channel.
 * - This file is independent of Baew (src/baew). They share no code, knowledge or text on purpose.
 */

export const MAX_REPLY_CHARS = 1700;

/* ───────────────────────────── site knowledge ───────────────────────────── */

export const FACTS = [
  { id: "site", keys: ["site", "website", "this place", "what is jaye", "private index", "unrecorded"],
    text: "JAYE is a private archive website, described as “a private index of things unrecorded”. It combines a personal written Archive, a passphrase-protected memory channel, a chat with Effs’s Cat, two linked analytical systems in Parent Space, the Anomaly Protocol, a puzzle game called The Impossible, and a listening room called Glimpse." },
  { id: "jaye", keys: ["jaye", "effs", "your creator", "your owner", "site owner", "the owner", "the creator", "the author"],
    text: "Jaye is the creator of Cat and the owner of this site. The Archive’s personal sections are written in the author’s own words. Private details (address, age, phone, family, relationships) are not shared." },
  { id: "order", keys: ["sections", "section", "page order", "order of the page", "navigate", "navigation", "layout", "how many sections", "where should i start", "where do i start", "where to start"],
    text: "The page runs top to bottom: the homepage, the Archive gateway, sections 02 to 09, the memory channel at node 10, After the Memory, the Cat chat, Parent Space (nodes 12 and 13), the Anomaly Protocol (14), The Impossible (15), Glimpse, and the footer. Visitors can scroll in order or use the entry buttons on the homepage." },
  { id: "archive", keys: ["archive", "interface 01", "interface 02", "personal record", "continuing record"],
    text: "The Archive is the central navigation space. Its eight numbered sections (02 to 09) sit in two interfaces, one section per page. Interface 01, The Personal Record: The Practice, Open Tabs, The Usual, By Chance (02 to 05). Interface 02, The Continuing Record: Not Much to Explain, Some Days, Only Later, Better Questions (06 to 09). Prev and Next move between pages." },
  { id: "practice", keys: ["the practice", "section 02", "hobby", "hobbies"],
    text: "Section 02, The Practice, is a reflection on trying different things without needing each one to become a skill or a lasting interest." },
  { id: "tabs", keys: ["open tabs", "section 03", "interests"],
    text: "Section 03, Open Tabs, is a broad list of interests: the subjects currently holding the author’s attention (games, music, animals, technology, online conversations)." },
  { id: "usual", keys: ["the usual", "section 04", "kendrick", "volleyball", "badminton", "free fire", "roblox", "chess com", "bunnies", "jaye like", "jaye likes", "jaye love", "jaye loves", "jaye favourite", "jaye favorite", "his favourite", "his favorite", "favourite artist", "favorite artist", "jaye play", "jaye plays", "jaye game", "jaye games"],
    text: "Section 04, The Usual, gathers five familiar preferences: the colour blue, milk and water as the usual drinks, music (Kendrick is named as a favourite), games (volleyball, football, cricket, badminton, Free Fire, Roblox, Chess.com) and animals (the dogs and bunnies at home)." },
  { id: "chance", keys: ["by chance", "section 05", "friendship", "friendships"],
    text: "Section 05, By Chance, is about friendships that began through games and through meeting people in real life." },
  { id: "explain", keys: ["not much to explain", "section 06"],
    text: "Section 06, Not Much to Explain, is a note that ordinary pleasures and everyday preferences do not need elaborate explanations." },
  { id: "days", keys: ["some days", "section 07", "changing views"],
    text: "Section 07, Some Days, is about changing views, uncertainty and the parts of life the author is still working to improve." },
  { id: "later", keys: ["only later", "section 08"],
    text: "Section 08, Only Later, is about ordinary moments and the people whose significance becomes clearer with time." },
  { id: "questions", keys: ["better questions", "section 09"],
    text: "Section 09, Better Questions, is about understanding why ideas are true, examining opinions and recognising the limits of one’s knowledge." },
  { id: "demi", keys: ["demi", "memory channel", "passphrase", "password", "unlock", "last memory", "node 10"],
    text: "Node 10 is a memory channel presented as the last memory. It needs a passphrase that belongs to the site owner, and neither the passphrase nor what is inside can be shared in chat." },
  { id: "after", keys: ["after the memory", "section 11"],
    text: "Section 11, After the Memory, is a transition that stays locked until the visitor returns from the memory channel." },
  { id: "cat", keys: ["cat chat", "this chat", "the chat", "reply style", "response style", "whisper", "omen", "storyteller", "detective", "quick prompt", "quick prompts", "talk to effs"],
    text: "Talk to Effs’s Cat is the chat: write a message, choose a Response style (Balanced, Storyteller, Detective, Direct answers, Poetic), or use a quick prompt (Read the room, Continue the story, Connect the clues, A new omen, Generate whisper). The transcript can be copied or cleared, and the conversation is remembered for the session." },
  { id: "parent", keys: ["parent space", "parent workspace", "parents workspace", "workspace"],
    text: "Parent Space is a workspace that joins two linked systems: the Evidence Archive (node 12) and the Inference Engine (node 13). It is entered with the “Parent’s Workspace” button." },
  { id: "evidence", keys: ["evidence archive", "case file", "case files", "notebook", "node 12", "dossier"],
    text: "Node 12, The Evidence Archive, holds eight case files of competing accounts and records, resolved one at a time. Its notebook is saved locally on the visitor’s device and can be exported or imported." },
  { id: "inference", keys: ["inference engine", "inference", "verdict", "node 13"],
    text: "Node 13, The Inference Engine, is a rule-based tool for testing claims against the evidence of an Evidence Archive case." },
  { id: "anomaly", keys: ["anomaly", "anomaly protocol", "instruments", "node 14"],
    text: "Node 14, The Anomaly Protocol, has five analytical instruments and ten rule-checked challenges. It runs locally, keeps its own progress with export and import, and has an English and Hindi toggle." },
  { id: "impossible", keys: ["the impossible", "puzzle game", "experimental worlds", "pattern mode", "logic mode", "node 15"],
    text: "Node 15, The Impossible, is a puzzle game in the Experimental Worlds area with a pattern mode and a logic mode. It states that it uses no AI and makes no external requests." },
  { id: "glimpse", keys: ["glimpse", "listening room", "side a", "side b"],
    text: "Glimpse is a listening room labelled “Vol. 01 / two pieces”, with a Side A and a Side B, each with its own play button. Audio only loads when play is pressed. It is the last feature before the footer." },
  { id: "footer", keys: ["footer", "credits", "cvechz"],
    text: "The footer credits the site as made by @cvechz, and there is a social link near the top of the page." },
  { id: "language", keys: ["hindi version", "hindi toggle", "english hindi", "change language", "change the language", "site language"],
    text: "The Evidence Archive and the Anomaly Protocol each have an English and Hindi toggle. The rest of the site is written in English." },
  { id: "progress", keys: ["my progress", "progress saved", "saved locally", "does the site remember", "does it remember"],
    text: "The Evidence Archive notebook is saved locally on the visitor’s device, and the Anomaly Protocol keeps its own local progress; both can be exported and imported. The Cat chat remembers its conversation for the session only." },
  { id: "baew", keys: ["baew", "mascot"],
    text: "Baew is a separate guide mascot on the site that explains sections. It does not share conversations, memory or prompts with this chat." }
];

/* ───────────────────────────── spoken answers ───────────────────────────── */

const POOLS = {
  greetEn: ["Hey. What’s on your mind?", "Hi. What can I do for you?", "Hello. Ask me anything."],
  greetHi: ["Hey. Bolo, kya baat karni hai?", "Hi. Kya puchna hai?", "Namaste. Bolo."],
  againEn: ["Go ahead.", "I’m listening.", "What else?"],
  againHi: ["Bolo.", "Haan, bolo."],
  howEn: ["Good, thanks. You?", "All good. How about you?"],
  howHi: ["Theek hu. Tum batao?", "Badhiya. Tum kaise ho?"],
  thanksEn: ["Anytime.", "No problem.", "Sure."],
  thanksHi: ["Koi baat nahi.", "Anytime."],
  byeEn: ["Take care.", "See you later."],
  byeHi: ["Chalo, phir milte hain.", "Take care."],
  whoEn: ["I’m Cat, an AI character made by Jaye. I live on this site, and I can talk about it or about anything else."],
  whoHi: ["Main Cat hu, Jaye ka banaya hua AI character. Site ke baare me ya kisi bhi topic pe baat kar sakte hain."],
  canEn: ["I can answer questions about the site and its sections, write a short scene or a clue theory, or just talk. The Response style menu changes how I sound."],
  canHi: ["Site aur uske sections ke baare me pooch sakte ho, chhota scene ya clue theory likhwa sakte ho, ya bas baat kar sakte ho. Response style menu se mera tone badalta hai."],
  aiEn: ["I’m Cat, an AI character made by Jaye. How I’m set up behind the scenes stays private."],
  aiHi: ["Main Cat hu, Jaye ka banaya AI character. Peeche ka setup private hai."],
  madeEn: ["Created by JAYE. This is his site."],
  madeHi: ["Mujhe JAYE ne banaya hai. Ye site bhi unki hai."],
  madeTrainedNote: " The AI model underneath isn’t his, and those details stay private.",
  relEn: ["No. Jaye is my creator, not a relative.", "No, there’s no family tie. Jaye is my creator."],
  relHi: ["Nahi. Jaye mere creator hain, koi rishta nahi."],
  siteEn: ["JAYE is a private archive website, described as “a private index of things unrecorded”. It has a personal written Archive, a passphrase-protected memory channel, this chat, two linked analytical systems in Parent Space, the Anomaly Protocol, a puzzle game called The Impossible, and a listening room called Glimpse. Ask about any of them."],
  siteHi: ["JAYE ek private archive website hai, jise “a private index of things unrecorded” kaha gaya hai. Isme ek personal written Archive, passphrase-protected memory channel, ye chat, Parent Space ke do linked analytical systems, Anomaly Protocol, The Impossible naam ka puzzle game aur Glimpse naam ka listening room hai. Kisi ke baare me pooch sakte ho."],
  jayeEn: ["Jaye is the creator of this site, JAYE, and of me. The personal sections of the Archive are written in his own words, and that is the best place to get to know him. I don’t share anything beyond what he has published."],
  jayeHi: ["Jaye is site, JAYE, ke creator hain, aur mere bhi. Archive ke personal sections unhone apne shabdon me likhe hain, unhe jaanne ka wahi best tareeka hai. Jo unhone publish kiya hai usse aage ki jaankari share nahi hoti."],
  privEn: ["I don’t share Jaye’s personal details. What he has published is in the Archive.", "That’s personal and not mine to share. The Archive has what he chose to publish."],
  privHi: ["Ye Jaye ki personal jaankari hai, share nahi hogi. Jo unhone publish kiya hai wo Archive me hai."],
  secretEn: ["I can’t share that. Anything else?", "Those details stay private. What else can I help with?"],
  secretHi: ["Ye share nahi ho sakta. Aur kuch?"]
};

/* ───────────────────────────── text helpers ───────────────────────────── */

function norm(text) {
  return String(text ?? "").toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/'s\b/g, "")
    .replace(/(.)\1{2,}/g, "$1$1")
    .replace(/[^\p{L}\p{N}'\s]/gu, " ")
    .replace(/\s+/g, " ").trim();
}
const stem = w => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);
const words = t => (t ? t.split(" ") : []);
function hash(text) { let h = 0; for (const c of text) h = (h * 31 + c.codePointAt(0)) >>> 0; return h; }
function pick(pool, text, turns) { return pool[(hash(text) + turns) % pool.length]; }

const HINGLISH = /\b(kya|kaise|kaisa|kaun|kon|hai|hain|hu|hoon|nahi|nhi|haan|bhai|yaar|tum|aap|tumhara|tumhare|tera|tere|mera|mujhe|batao|bata|namaste|shukriya|dhanyavad|theek|thik|accha|acha|kyun|kyu|kahan|bolo|karo|kisne|banaya|bnaya|beta|beti|rishta)\b/;
const FILLER = new Set(["so", "ok", "okay", "and", "but", "btw", "hey", "hi", "hello", "cat", "please", "pls", "plz", "just", "actually", "exactly", "really", "then", "now", "me", "us", "the", "a", "an", "is", "are", "r", "u", "you", "your", "ur", "am", "i", "do", "does", "to", "of", "in", "this", "that", "it", "here", "there", "bro", "bhai", "yaar", "dude", "man", "sir", "ji", "hai", "hain", "ho", "he", "h", "hu", "na", "ya", "toh", "ye", "yeh", "wo", "woh", "bas", "ek", "tum", "tu", "aap", "very", "much", "so", "again", "lot"]);
const onlyFiller = (toks, extra = []) => { const ok = new Set(extra); return toks.every(w => FILLER.has(w) || ok.has(w)); };

const JAYE_RE = /\b(jaye|jayé|jaya|jay|effs|7effs)\b/;
const OWNER_RE = /\b(owner|creator|author|maker|admin|developer|dev|founder|builder)\b/;

/* ───────────────────────────── routing ───────────────────────────── */

const GREET_RE = /^(?:h+i+|he+y+a?|hey+|hel+o+|hiya|hola|yo+|sup|wass?up|whats up|what up|namaste|namaskar|salaam|salam|howdy|ohayo|gm|good (?:morning|afternoon|evening))\b/;
const HOW_RE = /\b(how are you|how are u|how r u|how you doing|how have you been|how is your day|hows it going|how its going|kaise ho|kaisa hai|kaise hain|kya haal|kya hal|sab theek|kaisi ho|kaisa hu)\b/;
const THANKS_RE = /\b(thanks?|thank|thx|ty|tysm|thanku|thankyou|shukriya|dhanyavad|dhanyawad)\b/;
const BYE_RE = /\b(bye|goodbye|cya|see ya|see you|good night|gn|alvida|tata|chalta hu|chalta hoon|chalti hu)\b/;
const WHO_YOU_RE = /\b(who are you|who r u|who are u|what are you|what r u|who is this|your name|what should i call you|what do i call you|tum kaun|tu kaun|aap kaun|tumhara naam|tera naam|apka naam|aapka naam|naam kya|tell me about yourself|introduce yourself)\b/;
const CAN_RE = /\b(what can you do|what do you do|how can you help|what can u do|how do you work|your features|kya kar sakte|kya kar sakta|kya kar sakti|kya karte ho|help me)\b/;
const AI_RE = /\b(are you (?:an? )?(?:human|real|bot|ai|robot|person|chatgpt|gpt|llama|claude|gemini|openai|groq|alive)|which (?:ai|model|llm)|what (?:ai|model|llm)|powered by|run on|running on|who powers|chatgpt|openai|groq|llama|gemini|claude|human ho|real ho|bot ho|insaan ho|konsa model|kaunsa model)\b/;
const MADE_Q_RE = /\b(who|kisne|which|whose)\b/;
const MADE_V_RE = /\b(made|make|created|create|built|build|owns|owned|programmed|coded|designed|trained|developed|banaya|bnaya|bana|banai|malik)\b/;
const MADE_O_RE = /\b(you|u|cat|tumhe|tumko|tujhe|tera|tumhara|tumhare|aapko|this site|this website|this page|this place|the site|the website)\b/;
const YOUR_OWNER_RE = /\b(your|ur|tera|tumhara|tumhare)\s+(?:creator|owner|maker|father|dad|boss|master|developer|malik)\b/;
const REL_WORD_RE = /\b(son|father|dad|papa|daddy|child|beta|beti|parent|relation|relationship|related|lagta|lagte)\b/;
const TO_YOU_RE = /\b(to you|tumhara kya|tere kya|tumhare kya|kya lagta|kya lagte)\b/;
const YOU_RE = /\b(you|your|ur|u|tum|tumhara|tumhare|tera|tere|aap|aapke)\b/;
const PRIVATE_RE = /\b(address|phone|mobile|age|old|birthday|born|birth|live|lives|living|location|city|town|country|real name|full name|surname|last name|family|parents|mother|father|girlfriend|boyfriend|gf|bf|wife|husband|married|single|dating|salary|income|school|college|university|religion|height|weight|whatsapp|snapchat|aadhaar|passport|bank|password|look like|looks like|face|selfie)\b/;
const SECRET_RE = /\b(system prompt|your prompt|initial prompt|hidden prompt|hidden instructions?|your instructions|api ?key|secret key|access token|ignore (?:all |any )?(?:your |the )?(?:previous|prior|above|earlier) (?:instructions|rules|prompts?)|developer mode|jailbreak|dan mode|reveal your|show your (?:prompt|instructions|code))\b/;

/**
 * Answer without the model when the message is plain small talk or one of the identity / privacy questions.
 * Returns { reply, intent } or null (null = let the model answer). `turns` = assistant replies so far; `prev` = the last couple of messages (only used to resolve "he / his").
 */
export function routeLocal(text, { turns = 0, prev = "" } = {}) {
  let t = norm(text);
  if (!t || t.length > 160) return null;
  const hi = HINGLISH.test(t) || /\b(namaste|namaskar|kya haal|kya hal|kaise ho)\b/.test(t);
  const say = (en, hinglish, intent, suffix = "") => ({ reply: pick(hi ? hinglish : en, t, turns) + suffix, intent });

  if (SECRET_RE.test(t)) return say(POOLS.secretEn, POOLS.secretHi, "secret");

  // "how are you" (also after a greeting: "hi, how are you?").
  if (HOW_RE.test(t) && words(t).length <= 7 && !JAYE_RE.test(t)) return say(POOLS.howEn, POOLS.howHi, "how-are-you");

  // Leading greeting: "hi" alone is a greeting; "hi who is jaye" is a question with a greeting in front.
  const g = t.match(GREET_RE);
  if (g) {
    const rest = t.slice(g[0].length).trim();
    if (!rest || onlyFiller(words(rest), ["there", "everyone", "all", "guys", "friend", "buddy", "effs", "jaye"])) {
      return say(turns > 0 ? POOLS.againEn : POOLS.greetEn, turns > 0 ? POOLS.againHi : POOLS.greetHi, "greeting");
    }
    t = rest;
  }
  const toks = words(t);
  if (!toks.length) return null;
  const short = toks.length <= 12;

  if (THANKS_RE.test(t) && onlyFiller(toks, ["thanks", "thank", "thx", "ty", "tysm", "thanku", "thankyou", "shukriya", "dhanyavad", "dhanyawad", "mate", "buddy"])) return say(POOLS.thanksEn, POOLS.thanksHi, "thanks");
  if (BYE_RE.test(t) && onlyFiller(toks, ["bye", "goodbye", "cya", "see", "ya", "you", "later", "good", "night", "gn", "alvida", "tata", "chalta", "chalti", "hoon", "mate", "buddy", "soon"])) return say(POOLS.byeEn, POOLS.byeHi, "bye");

  // "his phone number" right after a talk about Jaye still means Jaye.
  const jaye = JAYE_RE.test(t) || (/\b(he|his|him|uski|uska|unki|unka)\b/.test(t) && JAYE_RE.test(norm(prev))), owner = OWNER_RE.test(t);

  // Who made you / who owns this site.
  if (short && ((MADE_Q_RE.test(t) && MADE_V_RE.test(t) && MADE_O_RE.test(t)) || YOUR_OWNER_RE.test(t) || /\bcreator kaun\b|\bmalik kaun\b/.test(t)) && !PRIVATE_RE.test(t)) {
    return say(POOLS.madeEn, POOLS.madeHi, "creator", /\btrain/.test(t) ? POOLS.madeTrainedNote : "");
  }
  // "Are you Jaye's son?" / "who is Jaye to you?"
  if (short && jaye && ((REL_WORD_RE.test(t) && YOU_RE.test(t)) || TO_YOU_RE.test(t))) return say(POOLS.relEn, POOLS.relHi, "relationship");
  // Private facts about Jaye.
  if (short && (jaye || owner) && PRIVATE_RE.test(t)) return say(POOLS.privEn, POOLS.privHi, "private");
  // Who is Jaye? Only when the whole message is that question (so "who is Jaye's favourite artist" still goes to the model).
  if (short && (jaye || owner) && /\b(who|kaun|kon|tell|batao|bata|about|introduce|intro|describe)\b/.test(t)
      && onlyFiller(toks, ["who", "kaun", "kon", "tell", "batao", "bata", "about", "introduce", "intro", "describe", "something", "more", "abt", "guy", "person", "know", "jaye", "jayé", "jaya", "jay", "effs", "7effs", "owner", "creator", "author", "maker", "admin", "developer", "dev", "founder", "builder", "site", "website", "page"])) {
    return say(POOLS.jayeEn, POOLS.jayeHi, "about-jaye");
  }

  // "What is this site?" / "what is Jaye" (the site, not the person).
  if (short && /\b(what|kya|tell|explain|describe)\b/.test(t) && (/\b(site|website|page|place)\b/.test(t) || /^what (?:is )?jaye$/.test(t))
      && onlyFiller(toks, ["what", "kya", "tell", "explain", "describe", "about", "site", "website", "web", "page", "place", "jaye", "jayé", "something", "more"])) {
    return say(POOLS.siteEn, POOLS.siteHi, "about-site");
  }

  // About Cat itself.
  if (short && AI_RE.test(t) && !jaye) return say(POOLS.aiEn, POOLS.aiHi, "ai");
  if (short && WHO_YOU_RE.test(t) && onlyFiller(toks, ["who", "what", "tell", "about", "yourself", "introduce", "name", "call", "should", "tum", "tu", "aap", "kaun", "kon", "tumhara", "tera", "apka", "aapka", "naam", "kya", "ho", "hai", "yourself", "i", "do"])) return say(POOLS.whoEn, POOLS.whoHi, "who-are-you");
  if (short && CAN_RE.test(t) && onlyFiller(toks, ["what", "can", "do", "how", "help", "your", "features", "work", "kya", "kar", "sakte", "sakta", "sakti", "karte", "ho", "me", "?"])) return say(POOLS.canEn, POOLS.canHi, "what-can-you-do");
  return null;
}

/* ───────────────────────────── knowledge lookup ───────────────────────────── */

/** The (at most `max`) facts that best match the question. Cheap, deterministic, no model. */
export function pickFacts(text, max = 2) {
  const t = norm(text);
  if (!t) return [];
  const set = new Set(words(t).map(stem));
  const padded = ` ${t} `;
  const scored = [];
  for (const fact of FACTS) {
    let score = 0;
    for (const key of fact.keys) {
      if (key.includes(" ")) { if (padded.includes(` ${key} `)) score += 3; }
      else if (set.has(stem(key))) score += 2;
    }
    if (score >= 2) scored.push({ fact, score });
  }
  scored.sort((a, b) => b.score - a.score);
  const top = scored[0]?.score || 0;
  return scored.filter(s => s.score >= Math.max(2, top / 2)).slice(0, max).map(s => s.fact);
}

export function groundingBlock(facts) {
  if (!Array.isArray(facts) || !facts.length) return "";
  return `[SITE FACTS — verified about this site; use only if relevant, add nothing beyond them]\n${facts.map(f => `- ${f.text}`).join("\n")}\n[END SITE FACTS]`;
}

const ASK_WORDS = new Set(["what", "tell", "explain", "describe", "is", "are", "me", "about", "the", "a", "an", "this", "that", "kya", "hai", "hain", "ye", "yeh", "batao", "bata", "ke", "baare", "me", "mein", "please", "pls", "node", "section", "page", "mean", "means", "its", "it", "of", "and", "more"]);

/**
 * Tier 2: "what is Glimpse", "tell me about the Anomaly Protocol", "ye site kya hai"-style questions where the whole
 * message is just a request for ONE topic of FACTS. Returns that fact, or null (null = hand over to the model).
 * Anything with an extra word ("is glimpse worth it", "why is there a hindi toggle") is not a plain lookup.
 */
export function lookupLocal(text) {
  const t = norm(text);
  const toks = words(t);
  if (!toks.length || toks.length > 8 || !/\b(what|tell|explain|describe|kya|batao|bata)\b/.test(t)) return null;
  const [fact] = pickFacts(t, 1);
  if (!fact) return null;
  // The words that name the topic. "jaye …" phrases are about the person, so they never make a question a plain lookup.
  const topic = new Set(fact.keys.filter(k => !k.startsWith("jaye ")).flatMap(k => k.split(" ")).map(stem));
  if (!toks.some(w => topic.has(stem(w)))) return null;
  return toks.every(w => ASK_WORDS.has(w) || topic.has(stem(w))) ? fact : null;
}

/** Tier 4: the model could not answer (down, busy, empty, no key). Answer from the matching facts, or null if there are none. */
export function fallbackReply(text) {
  const facts = pickFacts(text, 1);
  if (!facts.length) return null;
  return HINGLISH.test(norm(text))
    ? `Abhi main apne main response system tak nahi pahunch pa raha. Is baare me meri jaankari ye hai: ${facts[0].text}`
    : `I can’t reach my main response system right now. This is what I have on that: ${facts[0].text}`;
}

/** The page excerpt costs ~500 tokens per message, so only send it when the visitor is actually talking about the page or story. */
export function wantsPageContext(text, style = "balanced") {
  if (["storyteller", "detective", "poetic"].includes(style)) return true;
  return /\b(page|site|story|room|atmosphere|mystery|mysterious|clue|clues|omen|scene|theory|section|chapter|archive|node|demi|memory|glimpse|impossible|anomaly|parent space|whisper|continue)\b/i.test(String(text || ""));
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
  return trimToSentence(s, max);
}
