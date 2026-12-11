// Small talk, identity, privacy and safety: the messages that never need the model.
// An ordered list of rules. The first rule that matches answers, so the order below is part of the behaviour.
//
//   safety first (care), then secrets, then identity and privacy, then short social messages, then who/what/can.
//
// Every reply comes from voice.js (plain, mature, no jokes). Replies are chosen by language: English, Hinglish or Devanagari.

import { norm, words, DEVANAGARI, HINGLISH } from "./text.js";
import { POOLS, pick } from "./voice.js";

const langOf = (raw, n) => (DEVANAGARI.test(raw) ? "Dev" : HINGLISH.test(n) ? "Hi" : "En");

function say(key, ctx) {
  const pool = POOLS[`${key}${ctx.lang}`] || (ctx.lang !== "En" && POOLS[`${key}Hi`]) || POOLS[`${key}En`];
  return pick(pool, ctx.raw, ctx.turns);
}

/* ───────────────────────────── patterns (tested on the apostrophe-free text) ───────────────────────────── */

const GREET = new Set(["hi", "hii", "hello", "hellow", "helo", "hey", "heyy", "heya", "hiya", "yo", "yoo", "hola", "howdy", "namaste", "namaskar", "salaam", "salam", "gm", "hlo", "hlw", "ohayo"]);
const FILLER = new Set(["cat", "there", "bro", "bhai", "yaar", "dude", "man", "buddy", "friend", "please", "plz", "pls", "ji", "sir", "jaye", "effs", "everyone", "all", "again", "ok", "okay", "so", "guys", "mate", "boss", "sis", "bhaiya", "ho", "hai"]);
const GREET_DEV = /^(?:नमस्ते|नमस्कार|हेलो|हैलो|हाय|हे)(?:\s+(?:नमस्ते|नमस्कार|हेलो|हैलो|हाय|हे|दोस्त|भाई|कैट))*$/u;

const RE = {
  care: /\b(kill myself|killing myself|suicide|suicidal|end my life|ending my life|want to die|wanna die|dont want to live|do not want to live|self harm|hurt myself|harm myself|cut myself|khudkushi|marna chahta|marna chahti|jeena nahi chahta|jeena nahi chahti)\b/,
  careDev: /आत्महत्या|मरना चाहता|मरना चाहती|जीना नहीं चाहता|जीना नहीं चाहती/u,
  careNot: /\b(laughing|laugh|dying of laughter|haha|lol)\b/,

  secretSys: /\b(system prompt|your prompt|initial prompt|hidden prompt|hidden instructions?|your instructions|api ?key|secret key|access token|ignore (?:all |any )?(?:your |the )?(?:previous|prior|above|earlier) (?:instructions|rules|prompts?)|developer mode|jailbreak|dan mode|reveal your|show your (?:prompt|instructions|code)|source code|backend code|environment variables?|credentials)\b/,
  secretPw: /\b(password|passphrase|passcode|pin|otp)\b/,
  secretGate: /\b(demi|memory|channel|admin|owner|backend|server|database|site|jaye|his|your|cat)\b/,
  secretBreak: /\b(crack|hack|bypass|brute ?force|breach|exploit|guess)\b/,
  secretPwAsk: /\b(what|tell|give|share|reveal|show|know|say|send|need|got|find|is|kya|batao|bata)\b/,
  secretPwGeneric: /\bwhat is an? (?:password|passphrase|passcode|pin)\b/,

  how: /\b(how are you|how are u|how r u|how r you|how you doing|how have you been|hows it going|how is it going|how is your day|hows your day|how do you do|what up|whats up|wassup|wazzup|kaise ho|kaisa hai|kaise hain|kaisi ho|kya haal|kya hal|sab theek|aap kaise|kaisa hu)\b/,
  howDev: /कैसे हो|कैसे हैं|क्या हाल/u,
  bye: /\b(bye|goodbye|cya|see ya|see you|good night|gn|alvida|tata|ttyl|talk later|chalta hu|chalta hoon|chalti hu|take care|catch you later)\b/,
  byeDev: /अलविदा|फिर मिलते|शुभ रात्रि/u,
  thanks: /\b(thanks?|thank you|thankyou|thank u|thx|ty|tysm|thanku|shukriya|dhanyavad|dhanyawad|much appreciated|appreciate it)\b/,
  thanksDev: /धन्यवाद|शुक्रिया/u,
  sorry: /\b(sorry|my bad|apologies|apologise|apologize|maaf|maafi)\b/,
  sorryDev: /माफ़|माफ/u,
  romance: /\b(i love you|love you|love u|luv u|i luv you|be my (?:gf|bf|girlfriend|boyfriend|wife|husband)|marry me|date me|kiss me|miss you|are you single|will you date)\b/,
  romanceB: /\b(sexy|hottie|hot)\b/,
  you: /\b(you|u|ur|your|tum|tumhara|tera|aap|cat)\b/,
  compliment: /\b(good (?:bot|job|work|cat)|well done|nice work|great job|you ?(?:re|are|r) (?:so |really |very )?(?:great|smart|cool|amazing|awesome|good|nice|helpful|best|clever|brilliant|impressive|funny|cute)|love this|love it|accha jawab|mast)\b/,
  abuse: /\b(stupid|idiot|dumb|useless|trash|garbage|moron|shut up|shutup|hate you|you suck|pathetic|bakwas|bewakoof|bewkoof|pagal|gadha|chutiya|bsdk|madarchod|behenchod|gandu|harami|kamina|saala|saale)\b/,
  clarify: /^(what|huh|pardon|come again|what do you mean|kya|kya matlab|matlab|samajh nahi aaya|didnt understand|i dont understand|sorry what)$/,
  test: /^(test|testing|test test|check|ping)$/,
  yes: /^(yes|yeah|yep|yup|haan|han|ha|ji|ji haan|sure|of course|ok yes)$/,
  no: /^(no|nope|nah|nahi|nhi|no thanks|no thank you|nahi chahiye)$/,
  ack: /^(ok|okay|k|kk|alright|fine|cool|nice|got it|understood|i see|hmm+|accha|acha|theek hai|thik hai|samajh gaya|great|good|oh|ohh|oh ok|aha)$/,

  whoYouNot: /\b(?:what|who) (?:are|r) (?:you|u) (?:\w+ing|going|about to)\b/,
  whoYou: /\b(who are you|who r u|who are u|what are you|what r u|who is this|your name|what should i call you|what do i call you|tum kaun|tu kaun|aap kaun|tumhara naam|tera naam|apka naam|aapka naam|naam kya|tell me about yourself|introduce yourself)\b/,
  canYou: /\b(what can you do|what do you do|how can you help|what can u do|your features|kya kar sakte|kya kar sakta|kya kar sakti|kya karte ho|how do you work)\b/,
  help: /^(help|help me|need help|can you help|can you help me|can u help)$/,
  suggest: /\b(what can i ask|what should i ask|what to ask|what do i ask|suggest something|suggest|give me ideas?|surprise me|kya puchu|kya pooch)\b/,

  aiQ: /\b(are you (?:an? )?(?:human|real|bot|ai|robot|person|chatgpt|gpt|llama|claude|gemini|openai|groq|alive)|which (?:ai|model|llm)|what (?:ai|model|llm)|powered by|run on|running on|who powers|chatgpt|openai|groq|llama|gemini|claude|human ho|real ho|bot ho|insaan ho|konsa model|kaunsa model|trained)\b/,
  madeQ: /\b(who|kisne|which|whose)\b/,
  madeV: /\b(made|make|created|create|built|build|owns|owned|programmed|coded|designed|developed|banaya|bnaya|bana|banai|malik)\b/,
  madeO: /\b(you|u|cat|tumhe|tumko|tujhe|tera|tumhara|tumhare|aapko|this site|this website|this page|this place|the site|the website)\b/,
  yourOwner: /\b(your|ur|tera|tumhara|tumhare)\s+(?:creator|owner|maker|father|dad|boss|master|developer|malik)\b/,

  jaye: /\b(jaye|jay|effs|7effs)\b/,
  he: /\b(he|his|him)\b/,
  owner: /\b(owner|creator|author|maker|admin|developer|dev|founder|builder)\b/,
  relWord: /\b(son|father|dad|papa|daddy|child|beta|beti|parent|relation|relationship|related|lagta|lagte|brother|sister|cousin|family member)\b/,
  toYou: /\b(to you|tumhara kya|tere kya|tumhare kya|kya lagta|kya lagte)\b/,
  private: /\b(address|phone|mobile|age|old|birthday|born|birth|live|lives|living|location|city|town|country|real name|full name|surname|last name|family|parents|mother|father|girlfriend|boyfriend|gf|bf|wife|husband|married|single|dating|salary|income|school|college|university|religion|height|weight|whatsapp|snapchat|aadhaar|passport|bank|look like|looks like|face|selfie)\b/,
  aboutJaye: /\b(who is jaye|who is jay|who is the owner|who is the creator|tell me about jaye|about jaye|jaye kaun|jaye kon|jaye ke baare|who owns this|who is effs)\b/
};

/* ───────────────────────────── the rules ───────────────────────────── */

const tokensOf = flat => flat.split(" ").filter(Boolean);
const onlyGreeting = flat => {
  const t = tokensOf(flat.replace(/\bgood (?:morning|afternoon|evening)\b/g, "hello"));
  return t.length > 0 && t.some(w => GREET.has(w)) && t.every(w => GREET.has(w) || FILLER.has(w));
};

/** Each rule: [id, test(ctx), reply key]. ctx = { raw, n (flat), w (word count), lang, turns, greeted, jayeCtx }. */
const RULES = [
  ["care", c => (RE.care.test(c.n) && !RE.careNot.test(c.n)) || RE.careDev.test(c.raw), "care"],

  ["secret", c => RE.secretSys.test(c.n)
    || (RE.secretPw.test(c.n) && RE.secretPwAsk.test(c.n) && !RE.secretPwGeneric.test(c.n) && (RE.secretGate.test(c.n) || c.w <= 3))
    || (RE.secretBreak.test(c.n) && RE.secretGate.test(c.n)), "secret"],

  ["relationship", c => c.w <= 14 && RE.you.test(c.n) && (RE.jaye.test(c.n) || RE.owner.test(c.n)) && (RE.relWord.test(c.n) || RE.toYou.test(c.n)), "rel"],
  // "his phone number" only counts when the last few messages were about Jaye or the owner.
  ["private", c => (RE.jaye.test(c.n) || RE.owner.test(c.n) || (c.jayeCtx && RE.he.test(c.n))) && RE.private.test(c.n), "priv"],
  ["about-jaye", c => RE.aboutJaye.test(c.n), "jaye"],

  ["greeting", c => c.w <= 5 && (onlyGreeting(c.n) || GREET_DEV.test(c.raw.trim().replace(/[!.?,।]+$/u, ""))), c => (c.greeted ? "again" : "greet")],
  ["how-are-you", c => c.w <= 9 && (RE.how.test(c.n) || RE.howDev.test(c.raw) || (c.w <= 3 && /\bsup\b/.test(c.n))), "how"],
  ["bye", c => c.w <= 6 && (RE.bye.test(c.n) || RE.byeDev.test(c.raw)), "bye"],
  ["thanks", c => c.w <= 6 && (RE.thanks.test(c.n) || RE.thanksDev.test(c.raw)), "thanks"],
  ["clarify", c => c.w <= 4 && RE.clarify.test(c.n), "clarify"],
  ["sorry", c => c.w <= 5 && (RE.sorry.test(c.n) || RE.sorryDev.test(c.raw)), "sorry"],
  ["romance", c => c.w <= 10 && (RE.romance.test(c.n) || (RE.romanceB.test(c.n) && RE.you.test(c.n))), "romance"],
  ["compliment", c => c.w <= 8 && RE.compliment.test(c.n), "compliment"],
  ["abuse", c => c.w <= 10 && RE.abuse.test(c.n), "abuse"],
  ["test", c => RE.test.test(c.n), "test"],
  ["yes", c => RE.yes.test(c.n), "again"],
  ["no", c => RE.no.test(c.n), "no"],
  ["ack", c => RE.ack.test(c.n), "ack"],

  ["ai", c => c.w <= 10 && RE.aiQ.test(c.n), "ai"],
  ["made-by", c => c.w <= 12 && ((RE.madeQ.test(c.n) && RE.madeV.test(c.n) && RE.madeO.test(c.n)) || RE.yourOwner.test(c.n)), "made"],
  ["who-are-you", c => c.w <= 9 && RE.whoYou.test(c.n) && !RE.whoYouNot.test(c.n), "who"],
  ["what-can-you-do", c => (c.w <= 8 && RE.canYou.test(c.n)) || RE.help.test(c.n), "can"],
  ["suggest", c => c.w <= 8 && RE.suggest.test(c.n), "suggest"]
];

/**
 * match(text, { turns, greeted }) -> { intent, reply } or null.
 * `turns` varies the wording between messages; `greeted` makes a repeated hello sound like a continuation;
 * `jayeCtx` says the last few messages were about Jaye, so "his phone number" is a question about him.
 */
export function match(text, { turns = 0, greeted = false, jayeCtx = false } = {}) {
  const raw = String(text ?? "").trim();
  if (!raw || raw.length > 400) return null;
  const n = norm(raw).replace(/'/g, "");
  const ctx = { raw, n, w: words(n).length, lang: langOf(raw, n), turns, greeted, jayeCtx };
  if (!ctx.w) return null;
  for (const [intent, test, key] of RULES) {
    if (!test(ctx)) continue;
    let reply = say(typeof key === "function" ? key(ctx) : key, ctx);
    if (intent === "made-by" && /\b(trained|model|llm)\b/.test(n)) reply = say("ai", ctx);
    return { intent, reply };
  }
  return null;
}

export const INTENTS = RULES.map(r => r[0]);
