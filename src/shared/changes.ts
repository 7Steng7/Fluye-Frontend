export interface Piece { text: string; kind: "same" | "removed" | "added" }

const sound = (word: string) => word.toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\p{N}']/gu, "");

/** What changes, word by word, to go from one phrase to the other. Punctuation does not count. */
export function changes(before: string, after: string): Piece[] {
  const a = before.split(/\s+/).filter(Boolean);
  const b = after.split(/\s+/).filter(Boolean);
  const same = (i: number, j: number) => sound(a[i] ?? "") === sound(b[j] ?? "");
  // common[i][j]: words in common from a[i] and b[j] to the end.
  const common = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  const at = (i: number, j: number) => common[i]?.[j] ?? 0;
  for (let i = a.length - 1; i >= 0; i--) {
    const row = common[i] ?? [];
    for (let j = b.length - 1; j >= 0; j--) {
      row[j] = same(i, j) ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1));
    }
  }
  const pieces: Piece[] = [];
  const add = (kind: Piece["kind"], word = "") => {
    const last = pieces.at(-1);
    if (last?.kind === kind) last.text += ` ${word}`;
    else pieces.push({ kind, text: word });
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && same(i, j)) { add("same", b[j]); i++; j++; }
    else if (i < a.length && (j === b.length || at(i + 1, j) >= at(i, j + 1))) add("removed", a[i++]);
    else add("added", b[j++]);
  }
  return pieces;
}
