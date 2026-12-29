import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { api, type Word } from "@/shared/api";
import { DEMO } from "@/shared/demo";
import { clock, plural } from "@/shared/format";
import { Bubble, Phrase, WordDetail } from "@/shared/Phrase";
import { TOPICS, topicLabel } from "@/shared/topics";
import { Button, Card, card, Icon, Notice } from "@/shared/ui";
import { usePractice } from "./context";
import type { Status } from "./conversation";

const DEMO_HINTS: Record<Status, string> = {
  idle: "En esta demo se reproduce una conversación de ejemplo, sin micrófono ni sonido.",
  connecting: "", listening: "Turno del estudiante.", thinking: "El tutor prepara su respuesta.", speaking: "Turno del tutor.",
};

const STATUS: Record<Status, [title: string, hint: string]> = {
  idle: ["Listo para conversar", "Usa audífonos para que el tutor no se escuche a sí mismo."],
  connecting: ["Conectando…", "El navegador puede pedirte permiso para usar el micrófono."],
  listening: ["Te escucho", "Habla en inglés, sin prisa."],
  thinking: ["Pensando…", "El tutor prepara su respuesta."],
  speaking: ["El tutor está hablando", "Habla cuando quieras: se detiene y te escucha."],
};

function Orb({ status }: { status: Status }) {
  const active = status === "speaking";
  return (
    <div aria-hidden="true" className="grid size-56 place-items-center rounded-full border border-line">
      <div className={`grid size-44 place-items-center rounded-full border border-mint-line ${status === "listening" ? "animate-breathe" : ""}`}>
        <div className={`flex size-32 items-center justify-center gap-1.5 rounded-full transition-colors ${active || status === "listening" ? "bg-mint" : "bg-mint-line"}`}>
          {[18, 40, 26, 48, 22].map((height, index) => (
            <span
              key={index} style={{ height, animationDelay: `${index * 0.15}s` }}
              className={`w-1.5 rounded-full bg-on-mint ${active ? "animate-breathe" : ""}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(since);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  return <span className="font-mono">{clock(now - since)}</span>;
}

function DemoIntro() {
  return (
    <Card title="Un tutor de inglés que funciona en tu propio computador">
      <p className="text-soft">Hablas en voz alta, te responde como en una llamada y te muestra qué sonidos conviene practicar.</p>
      <ul className="mt-5 flex flex-col gap-4">
        {[
          ["Corrige sin cortar la charla", "Usa la forma correcta en su respuesta, en vez de detenerse a explicar una regla."],
          ["Escucha cómo pronuncias", "Compara los sonidos que dijiste con los esperados y marca los errores claros."],
          ["Cuida tu voz", "En la versión real, la conversación se procesa en tu equipo, sin servicios en la nube."],
        ].map(([title, text]) => (
          <li key={title} className="flex gap-3">
            <span className="mt-0.5 text-mint"><Icon name="check" /></span>
            <div><p className="font-semibold">{title}</p><p className="text-sm text-dim">{text}</p></div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function LastPhrase({ words, selected }: { words: Word[] | null; selected: Word | null }) {
  const flagged = words?.filter((word) => word.flagged) ?? [];
  const shown = selected && !flagged.includes(selected) ? [selected] : flagged;
  return (
    <Card title={selected && !flagged.includes(selected) ? "Palabra elegida" : "Tu última frase"} className="self-start">
      {!words && !selected ? (
        <p className="text-soft">Aquí verás los sonidos que conviene revisar de cada frase.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {shown.length > 0
            ? shown.map((word) => <WordDetail key={`${word.word}-${word.start_ms}`} word={word} />)
            : <p className="text-soft">No se marcó ninguna palabra.</p>}
          <p className="text-xs text-dim">Fluye solo marca errores claros. Una palabra sin marca no siempre está bien dicha.</p>
        </div>
      )}
    </Card>
  );
}

export function PracticePage() {
  const { state, topic, startedAt, muted, start, finish, toggleMute } = usePractice();
  const settings = useQuery({ queryKey: ["settings"], queryFn: api.settings });
  const [chosen, setChosen] = useState<string | null>(null);
  const [selected, setSelected] = useState<Word | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const live = state.status !== "idle";
  const [title, realHint] = STATUS[state.status];
  const hint = DEMO ? DEMO_HINTS[state.status] : realHint;
  const analyzed = state.turns.findLast((turn) => turn.words !== null);
  const pending = state.turns.some((turn) => turn.turnId !== null && turn.words === null);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [state.turns]);

  // The newest phrase replaces the word that was open.
  const [seen, setSeen] = useState(analyzed?.key);
  if (seen !== analyzed?.key) {
    setSeen(analyzed?.key);
    setSelected(null);
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[320px_1fr] xl:grid-cols-[340px_1fr_300px]">
      <h1 className="sr-only">Practicar</h1>
      <section className={`${card} flex flex-col items-center gap-6 self-start px-6 py-10 text-center lg:min-h-[560px] lg:justify-center`}>
        {live && (
          <p className="text-sm tracking-widest text-dim uppercase">
            {topicLabel(topic)} · {settings.data?.level}
            {startedAt > 0 && state.status !== "connecting" && <> · <Elapsed key={startedAt} since={startedAt} /></>}
          </p>
        )}
        <Orb status={state.status} />
        <div role="status">
          <p className="text-xl font-bold">{muted && live ? "Micrófono apagado" : title}</p>
          <p className="mt-1 text-sm text-dim">{muted && live ? "Enciéndelo para que el tutor te oiga." : hint}</p>
        </div>
        {live ? (
          <div className="flex gap-3">
            <button
              type="button" onClick={toggleMute} aria-pressed={muted} aria-label="Apagar el micrófono"
              className="grid size-12 place-items-center rounded-full border border-line bg-raised aria-pressed:text-coral"
            >
              <Icon name={muted ? "micOff" : "mic"} />
            </button>
            <Button kind="danger" onClick={() => void finish()} disabled={state.status === "connecting"}>
              <Icon name="stop" />Terminar sesión
            </Button>
          </div>
        ) : (
          <Button onClick={() => void start(DEMO ? "travel" : chosen)}><Icon name={DEMO ? "play" : "mic"} />{DEMO ? "Ver conversación" : "Empezar a hablar"}</Button>
        )}
      </section>

      <section aria-label="Conversación" className="flex min-w-0 flex-col gap-4">
        {state.error && <Notice tone="coral">{state.error}</Notice>}
        {DEMO && !live && state.turns.length === 0 && <DemoIntro />}
        {!live && !DEMO && state.turns.length === 0 && (
          <Card title="¿De qué quieres hablar?">
            <div role="group" aria-label="Tema" className="flex flex-wrap gap-2">
              {[null, ...Object.keys(TOPICS)].map((option) => (
                <button
                  key={option ?? ""} type="button" aria-pressed={chosen === option} onClick={() => setChosen(option)}
                  className="rounded-full border border-line px-4 py-2 text-soft aria-pressed:border-mint-line aria-pressed:bg-mint-deep aria-pressed:text-text"
                >
                  {topicLabel(option)}
                </button>
              ))}
            </div>
            <p className="mt-4 text-sm text-dim">En la conversación libre, el tutor propone temas de tus ajustes.</p>
          </Card>
        )}
        <div ref={list} className="flex max-h-[calc(100dvh-230px)] flex-col gap-3 overflow-y-auto" aria-live="polite">
          {state.turns.map((turn) => (
            <Bubble key={turn.key} speaker={turn.speaker}>
              {turn.words ? <Phrase text={turn.text} words={turn.words} selected={selected} onSelect={setSelected} /> : turn.text}
            </Bubble>
          ))}
        </div>
        {live && pending && <p className="text-sm text-dim">Analizando tu pronunciación…</p>}
        {!live && state.turns.length > 0 && (
          <p className="text-sm text-dim">{plural(state.turns.length, "turno", "turnos")} en la última conversación.</p>
        )}
      </section>

      <div className="lg:col-start-2 xl:col-start-3">
        {(live || state.turns.length > 0) && <LastPhrase words={analyzed?.words ?? null} selected={selected} />}
      </div>
    </div>
  );
}
