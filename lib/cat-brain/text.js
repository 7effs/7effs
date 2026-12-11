// Text helpers shared by the whole brain: normalising, stemming, language hints and a tiny edit-distance for typos.

/** Lower-case, strip punctuation and possessive 's, collapse stretched letters ("hiii" -> "hii"). Keeps Devanagari. */
export function norm(text) {
  return String(text ?? "").toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/'s\b/g, "")
    .replace(/(.)\1{2,}/g, "$1$1")
    .replace(/[^\p{L}\p{M}\p{N}'\s]/gu, " ")
    .replace(/\s+/g, " ").trim();
}

export const words = t => (t ? t.split(" ") : []);
export const stem = w => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);

export function hash(text) {
  let h = 0;
  for (const c of String(text)) h = (h * 31 + c.codePointAt(0)) >>> 0;
  return h;
}

export const DEVANAGARI = /[ऀ-ॿ]/;
export const HINGLISH = /\b(kya|kaise|kaisa|kaisi|kaun|kon|hai|hain|hu|hoon|nahi|nhi|haan|bhai|yaar|tum|aap|tumhara|tumhare|tera|tere|mera|mujhe|batao|bata|bataiye|namaste|shukriya|dhanyavad|theek|thik|accha|acha|kyun|kyu|kahan|kaha|bolo|karo|kisne|banaya|bnaya|beta|beti|rishta|aur|thoda|aage|pichla|maaf)\b/;

/** Optimal-string-alignment distance, giving up (returning max + 1) once it must exceed `max`. */
export function editDistance(a, b, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const m = a.length, n = b.length;
  let prev2 = null, prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= n; j++) {
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev2 = prev; prev = cur;
  }
  return prev[n];
}
