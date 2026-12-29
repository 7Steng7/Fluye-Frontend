import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import { api, type SessionDetail, type Sound } from "@/shared/api";
import { changes } from "@/shared/changes";
import { clock, plural, seconds, when } from "@/shared/format";
import { WordDetail } from "@/shared/Phrase";
import { soundName, tip } from "@/shared/sounds";
import { topicLabel } from "@/shared/topics";
import { buttonStyle, Card, errorText, Heading, Icon, Notice, Stat } from "@/shared/ui";

function SoundRow({ sound }: { sound: Sound }) {
  const often = sound.count > 1;
  const advice = tip({ word: sound.words[0] ?? "", sound_expected: sound.sound, sound_heard: sound.heard });
  const heard = !sound.sound ? "sobró este sonido" : sound.heard ? `sonó como /${sound.heard}/` : "no se oyó";
  return (
    <li className={`flex items-center gap-5 rounded-3xl border px-5 py-4 ${often ? "border-coral-line bg-coral-deep" : "border-line bg-raised"}`}>
      <span className={`grid size-14 shrink-0 place-items-center rounded-full bg-ink/60 font-mono text-xl ${often ? "text-coral" : "text-amber"}`}>
        {soundName(sound.sound, sound.heard, sound.words)}
      </span>
      <div>
        <p className="font-semibold">{plural(sound.count, "vez", "veces")} · {heard}</p>
        <p lang="en" className="text-sm text-soft">{sound.words.join(", ")}</p>
        {advice && <p className="mt-1 text-sm text-dim">{advice}</p>}
      </div>
    </li>
  );
}

const LOOK = { same: "", removed: "text-dim line-through", added: "font-semibold text-mint no-underline" };

function Corrections({ session, waiting }: { session: SessionDetail; waiting: boolean }) {
  const wrong = session.turns.flatMap((turn) => (turn.correction ? [{ ...turn, correction: turn.correction }] : []));
  if (session.summary.user_words === 0) return null;
  return (
    <div className="mt-5">
      <Card title="Correcciones del tutor">
        <ul className="flex flex-col gap-3">
          {wrong.map((turn) => (
            <li key={turn.id} lang="en" className="rounded-3xl border border-line bg-raised px-5 py-4 leading-relaxed wrap-anywhere">
              {changes(turn.text, turn.correction).map(({ kind, text }, index) => {
                const Tag = kind === "removed" ? "del" : kind === "added" ? "ins" : "span";
                return <Tag key={index} className={LOOK[kind]}>{text} </Tag>;
              })}
            </li>
          ))}
        </ul>
        <p role="status" className="mt-3 text-sm text-dim">
          {waiting ? "Revisando tus frases…"
            : !session.corrections_ready ? "No se pudieron revisar todas tus frases."
            : wrong.length === 0 ? "No se encontraron errores en tus frases."
            : "Las escribe el modelo del tutor y puede equivocarse."}
        </p>
      </Card>
    </div>
  );
}

/** The corrections are written when the session ends. After two minutes, something failed. */
const beingCorrected = (session: SessionDetail, now: number) =>
  !session.corrections_ready && now - Date.parse(session.ended_at ?? "") < 120_000;

export function SummaryPage() {
  const id = Number(useParams().id);
  const { data, error, dataUpdatedAt } = useQuery({
    queryKey: ["sessions", id],
    queryFn: () => api.session(id),
    // When the session ends, the last phrase may still be under analysis and the corrections come later.
    refetchInterval: ({ state }) =>
      state.dataUpdateCount < 4 || (state.data && beingCorrected(state.data, state.dataUpdatedAt)) ? 1500 : false,
  });
  if (error) return <Notice tone="coral">{errorText(error)}</Notice>;
  if (!data) return <Notice>Cargando el resumen…</Notice>;
  const { summary } = data;
  const share = summary.duration_ms ? Math.min(100, Math.round((100 * summary.user_speech_ms) / summary.duration_ms)) : 0;
  const flagged = data.turns.flatMap((turn) => turn.words.filter((word) => word.flagged).map((word) => ({ ...word, turn: turn.id })));
  return (
    <>
      <Heading over={`Sesión terminada · ${when(data.started_at)}`} title={`${topicLabel(data.topic)}, nivel ${data.level}`}>
        <Link to={`/historial/${id}`} className={buttonStyle("line")}>Ver en historial</Link>
        <Link to="/" className={buttonStyle("main")}><Icon name="mic" />Nueva sesión</Link>
      </Heading>
      <dl className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        <Stat value={clock(summary.duration_ms)} label="duración" />
        <Stat value={clock(summary.user_speech_ms)} label={`hablaste tú (${share} %)`} />
        <Stat value={String(summary.user_words)} label="palabras dichas" />
        <Stat value={String(summary.flagged_words)} label="palabras para revisar" tone="text-coral" />
        <Stat value={seconds(summary.response_ms)} label="respuesta media del tutor" tone="text-mint" />
      </dl>
      {summary.flagged_words === 0 ? (
        <Notice>
          {summary.user_words === 0
            ? "En esta sesión no se oyó ninguna frase tuya."
            : "No se marcó ninguna palabra. Fluye solo marca errores claros, así que puede haber otros que no detectó."}
        </Notice>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <Card title="Sonidos para practicar">
            <ul className="flex flex-col gap-3">
              {summary.sounds.map((sound) => <SoundRow key={sound.sound || `+${sound.heard}`} sound={sound} />)}
            </ul>
          </Card>
          <Card title="Palabras para revisar">
            <div className="flex flex-col gap-3">
              {flagged.map((word) => <WordDetail key={`${word.turn}-${word.start_ms}-${word.word}`} word={word} />)}
            </div>
          </Card>
        </div>
      )}
      <Corrections session={data} waiting={beingCorrected(data, dataUpdatedAt)} />
    </>
  );
}
