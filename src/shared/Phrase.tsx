import type { ReactNode } from "react";
import type { Word } from "./api";
import { linkWords, tip } from "./sounds";

export function Bubble({ speaker, children }: { speaker: "user" | "tutor"; children: ReactNode }) {
  const style = speaker === "user"
    ? "self-end rounded-br-md border border-mint-line/60 bg-mint-deep"
    : "self-start rounded-bl-md bg-raised";
  return (
    <div className={`max-w-[85%] rounded-3xl px-5 py-3 leading-relaxed wrap-anywhere ${style}`}>
      <span className="sr-only">{speaker === "user" ? "Tú: " : "Tutor: "}</span>
      <span lang="en">{children}</span>
    </div>
  );
}

/** The phrase with the flagged words underlined. Each one opens its detail. */
export function Phrase({ text, words, selected, onSelect }: {
  text: string;
  words: Word[];
  selected: Word | null;
  onSelect: (word: Word) => void;
}) {
  return linkWords(text, words).map(({ text: piece, word }, index) =>
    word?.flagged ? (
      <button
        key={index} type="button" aria-pressed={word === selected} onClick={() => onSelect(word)}
        className="underline decoration-coral decoration-wavy underline-offset-4 aria-pressed:text-coral"
      >
        {piece}
      </button>
    ) : piece,
  );
}

function Phones({ phones, sound }: { phones: string; sound: string | null }) {
  const at = sound ? phones.indexOf(sound) : -1;
  if (!sound || at === -1) return <>/{phones}/</>;
  return <>/{phones.slice(0, at)}<b className="text-coral">{sound}</b>{phones.slice(at + sound.length)}/</>;
}

export function WordDetail({ word }: { word: Word }) {
  const advice = tip(word);
  return (
    <div className="rounded-3xl border border-coral-line bg-coral-deep px-5 py-4">
      <div className="flex justify-between gap-4">
        <strong lang="en">{word.word}</strong>
        <span className="font-mono text-coral" aria-label={`Puntaje ${word.score} de 100`}>{word.score}</span>
      </div>
      <p className="mt-1 font-mono text-sm text-soft">
        esperado <Phones phones={word.expected} sound={word.sound_expected} />
        {" · "}oído <Phones phones={word.heard} sound={word.sound_heard} />
      </p>
      {advice && <p className="mt-2 text-sm text-soft">{advice}</p>}
    </div>
  );
}
