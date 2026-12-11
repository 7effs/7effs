// What Cat knows about the site, kept short on purpose: the brain is big, the answers are not.
//
// RULES FOR EVERY ENTRY
//  - Describe only what the page shows. Nothing invented, no links, no private details about Jaye.
//  - The memory channel gets its public doorway only: no passphrase, nothing about what is inside.
//  - The personal sections are written in the author's own words, so they are described in the third person.
//  - Plain statements only. Sentimental lines are left out so they are never repeated back as if they were Cat's own.
//  - Nothing here is shared with Baew (src/baew). Both describe the same page, and each keeps its own copy.
//
// FIELDS
//  id        stable name
//  title     what the page calls it
//  node      the number the page uses ("02", "10", "12 to 13"), if it has one
//  group     main | archive | special | systems | other | site
//  aliases   other PHRASES a visitor may type for it (the title is added automatically)
//  keys      distinctive single WORDS (or multi-word phrases) that point at it. Generic words ("game", "music") stay out,
//            because they would pull this entry into unrelated questions.
//  text      the direct answer to "what is it". One or two short sentences, 200 characters at most.
//  more      up to three follow-ups, each one short and standing alone: { k: contents|how|actions|connections|notes, t, on? }
//            `on` (optional) lists stemmed words that make a plain question get this item instead of the main text
//  related   ids of what naturally comes next
//  ask       example questions; the tests check that each one finds this entry
//  lookup    false = never answered directly, only used to ground the model
//  matchTitle false = the title is not matched as a phrase (the site is called JAYE, but "jaye" alone is also the person)
//  hi        optional Hinglish version of `text`

/** The page, top to bottom. Used for "where is it", "what is next", "list the sections" and the tour. */
export const ORDER = [
  "home", "archive", "practice", "open-tabs", "usual", "by-chance", "not-much", "some-days", "only-later", "better-questions",
  "memory-channel", "after-memory", "cat-chat", "parent-space", "evidence-archive", "inference-engine", "anomaly-protocol", "the-impossible", "glimpse", "footer"
];

export const ENTRIES = [
  {
    id: "home", title: "Homepage", group: "main",
    aliases: ["home page", "landing page", "opening page", "front page"],
    keys: ["scroll to enter"],
    text: "The opening page. From it you can scroll into the Archive, open the Cat chat, or go to the Experimental Worlds puzzles.",
    more: [
      { k: "contents", t: "It shows the JAYE title, Cat AI marked “Ask anything”, and Experimental Worlds marked “Logic · Patterns · Puzzles”." },
      { k: "how", t: "Scroll down to enter. The Archive begins with a gateway where you choose a route." }
    ],
    related: ["archive", "cat-chat"],
    ask: ["what is the homepage", "tell me about the home page", "explain the landing page"]
  },
  {
    id: "archive", title: "The Archive", node: "01", group: "main",
    aliases: ["archive gateway", "the gateway"],
    keys: ["archive", "gateway"],
    text: "The main navigation space. It holds the personal sections on beliefs, interests, people and memories, and you choose where to start.",
    more: [
      { k: "contents", t: "Two routes: Interface 01, The Personal Record (sections 02 to 05), and Interface 02, The Continuing Record (06 to 09)." },
      { k: "notes", t: "The gateway says there is no feed and no algorithm, only what the author chose to keep." }
    ],
    related: ["interfaces", "practice"],
    ask: ["what is the archive", "tell me about the archive", "explain the archive gateway"]
  },
  {
    id: "interfaces", title: "The two interfaces", group: "archive",
    aliases: ["interface 01", "interface 02", "interface 1", "interface 2", "interface one", "interface two", "personal record", "continuing record", "thoughts and details"],
    keys: ["interfaces"],
    text: "Interface 01, The Personal Record, holds sections 02 to 05. Interface 02, The Continuing Record, holds 06 to 09. Prev and Next move between pages.",
    more: [
      { k: "how", t: "Both link back to the Archive and across to each other." }
    ],
    related: ["practice", "not-much"],
    ask: ["what are the two interfaces", "tell me about the personal record", "what is the continuing record"]
  },
  {
    id: "practice", title: "The Practice", node: "02", group: "archive",
    aliases: ["the practice section"], keys: [],
    text: "Section 02. The author describes trying different things to see what they are like and whether they belong in their life, without needing each to become a skill.",
    more: [
      { k: "contents", t: "Some things become routine, some fade once understood, and some teach something even if the author never gets good at them." }
    ],
    related: ["open-tabs"],
    ask: ["what is the practice", "tell me about the practice section", "explain the practice"]
  },
  {
    id: "open-tabs", title: "Open Tabs", node: "03", group: "archive",
    aliases: [], keys: [],
    text: "Section 03. A varied list of what holds the author’s attention: games, music, animals, technology, conversations and things found online.",
    more: [
      { k: "notes", t: "Some interests stay, and some last only as long as the curiosity does." }
    ],
    related: ["usual"],
    ask: ["what is open tabs", "tell me about open tabs", "explain section open tabs"]
  },
  {
    id: "usual", title: "The Usual", node: "04", group: "archive",
    aliases: ["the usual section"],
    keys: ["kendrick", "volleyball", "badminton", "free fire", "roblox", "chess com", "bunnies",
      "jaye like", "jaye love", "jaye enjoy", "jaye favourite", "jaye favorite", "his favourite", "his favorite",
      "favourite artist", "favorite artist", "favourite colour", "favorite color", "favourite game", "favorite game", "jaye play", "jaye game"],
    text: "Section 04. Five familiar preferences: blue, milk and water, music, games and animals, including Kendrick, several sports and games, and the dogs and bunnies at home.",
    more: [
      { k: "contents", t: "Games listed: volleyball, football, cricket, badminton, Free Fire, Roblox and Chess.com.", on: ["game", "sport", "play"] }
    ],
    related: ["by-chance"],
    ask: ["what is the usual", "tell me about the usual section", "what games does jaye play", "who is jaye's favourite artist"]
  },
  {
    id: "by-chance", title: "By Chance", node: "05", group: "archive",
    aliases: [], keys: [],
    text: "Section 05. About friends met through games and people met in real life, none of it planned.",
    more: [
      { k: "connections", t: "It closes Interface 01." }
    ],
    related: ["not-much"],
    ask: ["what is by chance", "tell me about by chance", "explain the by chance section"]
  },
  {
    id: "not-much", title: "Not Much to Explain", node: "06", group: "archive",
    aliases: [], keys: [],
    text: "Section 06. Ordinary things that make a day better, such as conversation, laughter, late-night gaming and music, with a note that they need no big explanation.",
    more: [
      { k: "connections", t: "It opens Interface 02." }
    ],
    related: ["some-days"],
    ask: ["what is not much to explain", "tell me about not much to explain", "explain section not much to explain"]
  },
  {
    id: "some-days", title: "Some Days", node: "07", group: "archive",
    aliases: [], keys: [],
    text: "Section 07. Changed beliefs, open questions about oneself and areas the author wants to improve, with room left for uncertainty.",
    more: [],
    related: ["only-later"],
    ask: ["what is some days", "tell me about some days", "explain the some days section"]
  },
  {
    id: "only-later", title: "Only Later", node: "08", group: "archive",
    aliases: [], keys: [],
    text: "Section 08. Ordinary moments, people and mistakes whose importance only became clear later.",
    more: [
      { k: "contents", t: "It also acknowledges people who stayed, left or became memories." }
    ],
    related: ["better-questions"],
    ask: ["what is only later", "tell me about only later", "explain the only later section"]
  },
  {
    id: "better-questions", title: "Better Questions", node: "09", group: "archive",
    aliases: [], keys: [],
    text: "Section 09, the last numbered section. The author prefers understanding why an idea holds over accepting it, and values knowing the limits of what one knows.",
    more: [
      { k: "connections", t: "The memory channel at node 10 comes next." }
    ],
    related: ["memory-channel"],
    ask: ["what is better questions", "tell me about better questions", "explain the better questions section"]
  },
  {
    id: "memory-channel", title: "The memory channel", node: "10", group: "special",
    aliases: ["memory channel", "memory system", "last memory", "enter memory system"],
    keys: ["demi", "passphrase", "gate"],
    text: "Node 10, a memory channel behind a passphrase. It is open only to visitors given access, and neither the passphrase nor what is inside can be shared here.",
    more: [
      { k: "how", t: "“Enter memory system” opens a prompt that asks for the passphrase." },
      { k: "connections", t: "Leaving it unlocks After the Memory." }
    ],
    related: ["after-memory"],
    ask: ["what is demi", "what is the memory channel", "how do i unlock demi"]
  },
  {
    id: "after-memory", title: "After the Memory", node: "11", group: "special",
    aliases: ["after memory"], keys: [],
    text: "Section 11, a transition that stays locked until you return from the memory channel. Its heading is “The story stays. The system moves.”",
    more: [
      { k: "connections", t: "The interactive systems follow: the Cat chat, Parent Space, the Anomaly Protocol and The Impossible." }
    ],
    related: ["cat-chat"],
    ask: ["what is after the memory", "tell me about after the memory", "how do i open after the memory"]
  },
  {
    id: "cat-chat", title: "Talk to Effs’s Cat", group: "systems",
    aliases: ["cat chat", "the cat chat", "cat ai", "talk to cat", "talk to effs cat", "effs cat", "quick prompt", "quick prompts", "read the room", "continue the story", "connect the clues", "new omen", "generate whisper", "response style", "reply style", "reply styles"],
    keys: ["storyteller", "omen", "whisper"],
    text: "The chat with Effs’s Cat. Write a message, pick a reply style, or use a quick prompt such as Read the room or A new omen.",
    more: [
      { k: "how", t: "Styles: Balanced, Storyteller, Detective, Direct answers and Poetic. The chat is remembered for the session." },
      { k: "actions", t: "You can copy the transcript or clear the chat. Messages can be up to 1,200 characters." }
    ],
    related: ["chat-controls", "parent-space"],
    ask: ["what is the cat chat", "tell me about talk to effs cat", "what are the quick prompts", "what are the reply styles"]
  },
  {
    id: "chat-controls", title: "Chat controls", group: "systems",
    aliases: ["clear chat", "clear the chat", "clear conversation", "clear the conversation", "copy transcript", "copy the transcript", "copy chat", "copy reply", "include page context", "page context", "message limit", "character limit", "shift enter", "new line"],
    keys: [],
    text: "In the chat: pick a Response style, tick “Include page context”, use quick prompts, copy a reply or the transcript, or clear the chat. Enter sends, Shift+Enter adds a line, 1,200 characters max.",
    more: [],
    related: ["cat-chat"],
    ask: ["how do i clear the chat", "how do i copy the transcript", "what is include page context", "what is the message limit"]
  },
  {
    id: "parent-space", title: "Parent Space", node: "12 to 13", group: "systems",
    aliases: ["parent workspace", "parents workspace", "parent's workspace"],
    keys: ["workspace"],
    text: "A workspace that joins the Evidence Archive (node 12) and the Inference Engine (node 13). Read the case files first, then test claims against them.",
    more: [
      { k: "how", t: "Open it with “Parent’s Workspace” and use Return to come back." },
      { k: "connections", t: "The Anomaly Protocol and The Impossible sit outside it." }
    ],
    related: ["evidence-archive", "inference-engine"],
    ask: ["what is parent space", "tell me about parent space", "how do i open parent space", "what is the parent workspace"]
  },
  {
    id: "evidence-archive", title: "The Evidence Archive", node: "12", group: "systems",
    aliases: ["evidence archive", "case files", "case file", "the cases"],
    keys: ["evidence", "dossier", "notebook", "witness", "unlit observatory"],
    text: "Node 12. Eight case files of competing accounts and records. You choose the claim the cited record actually supports, and each solved case unlocks the next.",
    more: [
      { k: "contents", t: "The first case is The Unlit Observatory. Each has a timeline, witness statements and an evidence register." },
      { k: "actions", t: "Notebook entries save locally. You can export or import your investigation and switch to Hindi." }
    ],
    related: ["inference-engine"],
    ask: ["what is the evidence archive", "tell me about the case files", "how do the cases work", "how do i use the evidence archive"]
  },
  {
    id: "inference-engine", title: "The Inference Engine", node: "13", group: "systems",
    aliases: ["inference engine", "claim testing", "claim status", "claim statuses"],
    keys: ["inference", "verdict", "established", "contradicted", "undetermined"],
    text: "Node 13. A rule-based tool that tests a claim against a case’s evidence and shows whether it is established, contradicted, undetermined or an unsupported attribution.",
    more: [
      { k: "how", t: "Select a claim, link the evidence, and read the status with its explanation." },
      { k: "connections", t: "It reads the same cases as the Evidence Archive." }
    ],
    related: ["anomaly-protocol"],
    ask: ["what is the inference engine", "tell me about the inference engine", "how do i use the inference engine", "what are the claim statuses"]
  },
  {
    id: "anomaly-protocol", title: "The Anomaly Protocol", node: "14", group: "systems",
    aliases: ["anomaly protocol", "five modules", "five instruments", "the modules"],
    keys: ["anomaly", "contradiction lab", "constraint chamber", "pattern anomaly", "impossible protocol", "counterexample terminal"],
    text: "Node 14. Five analytical instruments with ten rule-checked challenges. Answers are validated by fixed rules, not AI, and everything runs locally.",
    more: [
      { k: "contents", t: "Modules: Contradiction Lab, Constraint Chamber, Pattern Anomaly, Impossible Protocol and Counterexample Terminal." },
      { k: "actions", t: "You can export and import a protocol record and switch to Hindi." }
    ],
    related: ["the-impossible"],
    ask: ["what is the anomaly protocol", "tell me about the anomaly protocol", "how does the anomaly protocol work", "what are the five modules"]
  },
  {
    id: "the-impossible", title: "The Impossible", node: "15", group: "systems",
    aliases: ["experimental worlds", "impossible game", "the impossible game", "puzzle game", "two modes", "pattern mode", "logic mode"],
    keys: ["impossible", "puzzle", "puzzles", "pattern and sequence", "logic and deduction", "enter the challenge"],
    text: "Node 15, in Experimental Worlds. A puzzle game with two modes, Pattern & Sequence and Logic & Deduction. No timer, no penalty, no AI.",
    more: [
      { k: "how", t: "Choose “Enter the challenge”, then a mode and difficulty. “Reset this mode” clears progress." }
    ],
    related: ["glimpse"],
    ask: ["what is the impossible", "tell me about the impossible game", "how do i play the impossible", "what are the two modes"]
  },
  {
    id: "glimpse", title: "Glimpse", group: "other",
    aliases: ["listening room"],
    keys: ["glimpse", "side a", "side b", "vol 01", "audio", "listen", "listening"],
    text: "A listening room, “Vol. 01 / two pieces”, with a Side A and a Side B. Audio loads only when you press play.",
    more: [
      { k: "notes", t: "It is the last feature before the footer." }
    ],
    related: ["footer"],
    ask: ["what is glimpse", "tell me about the listening room", "how do i play glimpse", "what are side a and side b"]
  },
  {
    id: "footer", title: "The footer and links", group: "other",
    aliases: ["footer", "credits", "social link"],
    keys: ["cvechz", "instagram", "insta"],
    text: "The end of the page. It credits the site as made by @cvechz, and a social link near the top opens an Instagram profile.",
    more: [],
    related: ["home"],
    ask: ["what is the footer", "who is credited in the footer", "what is the social link"]
  },
  {
    id: "site", title: "JAYE", group: "site", matchTitle: false,
    aliases: ["this site", "this website", "this place", "this page", "jaye site", "what is jaye", "private index", "ye site", "yeh site", "ye website", "yeh website", "is site", "is website"],
    keys: ["unrecorded"],
    text: "JAYE is a private archive website, “a private index of things unrecorded”. It has a personal Archive, a protected memory channel, the Cat chat, Parent Space, the Anomaly Protocol, The Impossible and Glimpse.",
    hi: "JAYE ek private archive website hai. Isme personal Archive, protected memory channel, Cat chat, Parent Space, Anomaly Protocol, The Impossible aur Glimpse hain.",
    more: [
      { k: "how", t: "Scroll top to bottom, or use the entry buttons on the homepage." }
    ],
    related: ["archive", "cat-chat"],
    ask: ["what is this site", "what is this website", "what is jaye", "tell me about this place"]
  },
  {
    id: "order", title: "Page order", group: "site",
    aliases: ["page order", "order of the page", "how is the page organised", "how is the page organized", "how is the site organised", "how is the site organized", "how many sections", "page layout", "page structure", "site structure", "first section", "last section"],
    keys: ["navigate", "navigation", "layout"],
    text: "Top to bottom: homepage, Archive, sections 02 to 09, memory channel (10), After the Memory (11), Cat chat, Parent Space (12, 13), Anomaly Protocol (14), The Impossible (15), Glimpse, footer.",
    more: [],
    related: ["archive"],
    ask: ["what is the page order", "how is the page organised", "how many sections are there", "how do i navigate the site"]
  },
  {
    id: "progress", title: "Saved progress", group: "site",
    aliases: ["my progress", "is my progress saved", "progress saved", "saved locally", "does the site remember", "does it remember", "save my progress"],
    keys: [],
    text: "The Evidence Archive notebook saves locally on your device, and the Anomaly Protocol keeps its own local progress. Both can export and import. The Cat chat remembers the session.",
    more: [],
    related: ["evidence-archive", "anomaly-protocol"],
    ask: ["is my progress saved", "does the site remember what i did", "what is saved locally"]
  },
  {
    id: "ai-use", title: "Where AI is used", group: "site",
    aliases: ["does this site use ai", "is the site ai", "is the puzzle game ai", "is the game ai", "are the challenges generated by ai", "ai generated", "is it ai generated"],
    keys: [],
    text: "Only the Cat chat can use an AI service. The Anomaly Protocol and The Impossible are rule-based and make no AI calls.",
    more: [],
    related: ["cat-chat"],
    ask: ["does this site use ai", "is the puzzle game ai", "are the challenges generated by ai"]
  },
  {
    id: "language", title: "Language options", group: "site",
    aliases: ["hindi version", "hindi toggle", "hindi option", "is there a hindi version", "change language", "change the language", "site language", "english and hindi", "language toggle"],
    keys: [],
    text: "The Evidence Archive and the Anomaly Protocol have an English and Hindi toggle. The rest of the site is in English.",
    more: [],
    related: ["evidence-archive", "anomaly-protocol"],
    ask: ["is there a hindi version", "can i change the language", "does the site have a hindi toggle"]
  },
  {
    id: "baew", title: "Baew", group: "site",
    aliases: ["baew", "the mascot", "guide mascot", "baew guide", "hide baew", "bring baew back"],
    keys: ["mascot"],
    text: "Baew is a separate guide mascot that explains sections. It shares nothing with this chat. The × beside it hides it, and a small Baew button brings it back.",
    more: [
      { k: "actions", t: "Drag it to move it, or tap it for its menu." }
    ],
    related: ["cat-chat"],
    ask: ["what is baew", "who is baew", "how do i hide baew", "how do i bring baew back"]
  },
  {
    id: "jaye", title: "Jaye", group: "site", lookup: false,
    aliases: ["jaye", "the creator", "the owner", "the author", "site owner", "your creator", "your owner"],
    keys: ["effs"],
    text: "Jaye is the creator of Cat and the owner of this site. The Archive’s personal sections are in the author’s own words. Private details are not shared.",
    more: [],
    related: ["archive"],
    ask: []
  }
];
