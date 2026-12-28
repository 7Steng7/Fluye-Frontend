import type { Word } from "./api";

const TIPS: Record<string, string> = {
  "θ": "Pon la punta de la lengua entre los dientes y sopla suave, sin voz.",
  "ð": "Pon la punta de la lengua entre los dientes y haz vibrar la voz.",
  "ɪ": "Más corta y relajada que la «i» del español, casi hacia la «e».",
  "iː": "Es una «i» larga: sonríe y sostenla.",
  "æ": "Abre la boca como para «a» y estira los labios hacia la «e».",
  "ʌ": "Una «a» corta y relajada, con la boca apenas abierta.",
  "ʊ": "Una «u» corta y relajada, sin adelantar tanto los labios.",
  "v": "Los dientes de arriba tocan el labio de abajo, y la voz vibra.",
  "z": "Como una «s», pero con la voz vibrando, como el zumbido de una abeja.",
  "dʒ": "Empieza con la lengua pegada al paladar, como una «d» seguida de «y» fuerte.",
  "j": "Suave, como la «i» de «hielo».",
  "ʃ": "Como cuando pides silencio: «shhh», sin el golpe de la «ch».",
  "h": "Solo aire, como cuando empañas un vidrio. Más suave que la «j».",
  "ŋ": "Como la «n» de «tango»: la lengua toca atrás, no adelante.",
};

export function tip(word: Pick<Word, "word" | "sound_expected" | "sound_heard">): string | null {
  const { sound_expected: expected, sound_heard: heard } = word;
  if (!expected && heard) {
    if (/ed$/i.test(word.word)) return "Aquí la «-ed» no es otra sílaba: di solo el sonido final, pegado a la palabra.";
    if (/^s/i.test(word.word)) return "Empieza directo con la «s», sin una «e» antes.";
    return `Sobra un sonido /${heard}/.`;
  }
  if (expected && !heard) return `Faltó el sonido /${expected}/.`;
  return expected ? (TIPS[expected] ?? null) : null;
}

/** Short name of a sound for its circle. A sound that was added has no expected one. */
export function soundName(sound: string, heard: string, words: string[]): string {
  if (sound) return sound;
  if (words.length && words.every((word) => word.endsWith("ed"))) return "-ed";
  return `+${heard}`;
}

const clean = (token: string) => token.replace(/^[\s.,?!;:"“”…]+|[\s.,?!;:"“”…]+$/g, "").replace("’", "'").toLowerCase();

/** Splits a phrase and links each piece with its analysis. Some words are never analyzed. */
export function linkWords(text: string, words: Word[]): { text: string; word: Word | null }[] {
  let next = 0;
  return text.split(/(\s+)/).filter(Boolean).map((piece) => {
    const found = words.findIndex((word, index) => index >= next && word.word.toLowerCase() === clean(piece));
    // A match far ahead would leave the words in between without their mark.
    if (!piece.trim() || found === -1) return { text: piece, word: null };
    next = found + 1;
    return { text: piece, word: words[found] ?? null };
  });
}
