import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { api, type Health, type Level, type Settings } from "@/shared/api";
import { DEMO } from "@/shared/demo";
import { gigabytes, plural } from "@/shared/format";
import { TOPICS, topicLabel } from "@/shared/topics";
import { Button, Card, errorText, Heading, Icon, Notice, Options } from "@/shared/ui";

const LEVELS = (["A2", "B1", "B2", "C1"] as Level[]).map((level) => ({ value: level, label: level }));
const PAUSES = [
  { value: 0, label: "Automático" },
  ...[1.5, 2.5, 4, 6, 8].map((value) => ({ value, label: `${value.toLocaleString("es")} s` })),
];
const VOICES = [
  { id: "af_heart", name: "Heart", detail: "EE. UU. · femenina" },
  { id: "af_bella", name: "Bella", detail: "EE. UU. · femenina" },
  { id: "am_michael", name: "Michael", detail: "EE. UU. · masculina" },
  { id: "am_fenrir", name: "Fenrir", detail: "EE. UU. · masculina" },
  { id: "bf_emma", name: "Emma", detail: "Británica · femenina" },
  { id: "bm_george", name: "George", detail: "Británica · masculina" },
];
/** Measured in docs/pruebas/rendimiento.md. */
const MODELS = [
  { use: "Voz a texto", name: "Whisper large-v3-turbo", step: "speech_to_text", where: "GPU", memory: "≈ 1,0 GB" },
  { use: "Tutor", name: "Qwen 3.5 de 4B · 4 bits (Ollama)", step: "tutor", where: "GPU", memory: "≈ 2,9 GB" },
  { use: "Voz del tutor", name: "Kokoro", step: "tutor_voice", where: "GPU", memory: "≈ 0,6 GB" },
  { use: "Pronunciación", name: "Wav2Vec2 de fonemas", step: "pronunciation", where: "CPU", memory: "sin GPU" },
];

function Voices({ value, onChange }: { value: string; onChange: (voice: string) => void }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => () => audio.current?.pause(), []);
  const listen = (voice: string) => {
    audio.current?.pause();
    audio.current = new Audio(`/api/v1/voices/${voice}/sample`);
    // Pausing it to play another one also rejects, and that is not a failure.
    audio.current.play().then(() => setFailed(false), (error: Error) => setFailed(error.name !== "AbortError"));
  };
  return (
    <>
      <div role="group" aria-label="Voz" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {VOICES.map(({ id, name, detail }) => (
          <div key={id} className={`flex items-center gap-3 rounded-3xl border p-3 ${id === value ? "border-mint-line bg-mint-deep" : "border-line bg-ink/40"}`}>
            {!DEMO && <button
              type="button" aria-label={`Escuchar a ${name}`} onClick={() => listen(id)}
              className={`grid size-10 shrink-0 place-items-center rounded-full ${id === value ? "bg-mint text-on-mint" : "bg-raised"}`}
            >
              <Icon name="play" />
            </button>}
            <button type="button" aria-pressed={id === value} onClick={() => onChange(id)} className="flex-1 text-left">
              <span className="block font-semibold">{name}</span>
              <span className="block text-sm text-soft">{detail}</span>
            </button>
          </div>
        ))}
      </div>
      {failed && <p role="alert" className="mt-3 text-sm text-coral">No se pudo reproducir la voz.</p>}
    </>
  );
}

function Threshold({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const [moving, setMoving] = useState<number | null>(null);
  const shown = moving ?? value;
  const save = () => {
    if (moving !== null && moving !== value) onChange(moving);
    setMoving(null);
  };
  return (
    <>
      <label className="block">
        <span className="flex justify-between font-semibold">
          Marcar palabras con puntaje menor a <span className="font-mono text-mint">{shown}</span>
        </span>
        <input
          type="range" min={0} max={100} step={5} value={shown} className="my-3 w-full"
          onChange={(event) => setMoving(Number(event.target.value))} onPointerUp={save} onKeyUp={save} onBlur={save}
        />
      </label>
      <p className="text-sm text-dim">Más bajo: solo los errores claros. Por encima de 60 empieza a marcar palabras bien dichas. Vale para las próximas frases.</p>
    </>
  );
}

function DeleteAudio() {
  const [asking, setAsking] = useState(false);
  const remove = useMutation({ mutationFn: api.deleteAudio, onSettled: () => setAsking(false) });
  return (
    <div className="mt-5" role="group" aria-label="Audio guardado">
      {asking ? (
        <div className="flex flex-wrap items-center gap-2">
          <p className="w-full text-sm text-soft">Se borran todas las grabaciones. Las conversaciones escritas se conservan.</p>
          <Button kind="danger" disabled={remove.isPending} onClick={() => remove.mutate()}>Borrar</Button>
          <Button kind="line" onClick={() => setAsking(false)}>Cancelar</Button>
        </div>
      ) : (
        <Button kind="warn" onClick={() => setAsking(true)}>Borrar el audio guardado</Button>
      )}
      <p role="status" className="mt-2 text-sm text-soft">
        {remove.data && (remove.data.deleted ? `Se borró ${plural(remove.data.deleted, "grabación", "grabaciones")}.` : "No había audio guardado.")}
        {remove.error && errorText(remove.error)}
      </p>
    </div>
  );
}

function Models({ health }: { health: Health }) {
  const memory = health.gpu_memory_mb;
  return (
    <Card
      className="lg:col-span-2"
      title={
        <span className="flex flex-wrap justify-between gap-2">
          Modelos en este equipo
          {memory && <span className="text-sm font-normal text-soft">{health.gpu_name} · <span className="font-mono text-text">{gigabytes(memory.used)} de {gigabytes(memory.total)} GB</span> en uso</span>}
        </span>
      }
    >
      {memory && (
        <div aria-hidden="true" className="mb-3 h-2.5 rounded-full bg-raised">
          <div className="h-full rounded-full bg-mint" style={{ width: `${(100 * memory.used) / memory.total}%` }} />
        </div>
      )}
      <ul>
        {MODELS.map((model) => {
          const ready = health.steps[model.step] === "ready";
          return (
            <li key={model.step} className="grid grid-cols-2 items-center gap-x-4 gap-y-1 border-b border-line py-3.5 last:border-0 md:grid-cols-[1fr_2fr_4rem_7rem_6rem]">
              <span>{model.use}</span><span className="text-soft">{model.name}</span>
              <span className="w-fit rounded-full bg-raised px-3 py-0.5 text-sm">{model.where}</span>
              <span className="font-mono text-sm md:text-right">{model.memory}</span>
              <span className={`text-sm md:text-right ${ready ? "text-mint" : "text-coral"}`}>{ready ? "● Listo" : "○ No está"}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-sm text-dim">La memoria en uso incluye la de Windows y las demás aplicaciones.</p>
    </Card>
  );
}

export function SettingsPage({ health }: { health: Health | null }) {
  const queries = useQueryClient();
  const { data, error } = useQuery({ queryKey: ["settings"], queryFn: api.settings });
  const save = useMutation({
    mutationFn: api.saveSettings,
    onMutate: async (changes: Partial<Settings>) => {
      await queries.cancelQueries({ queryKey: ["settings"] });
      const before = queries.getQueryData<Settings>(["settings"]);
      queries.setQueryData<Settings>(["settings"], (old) => old && { ...old, ...changes });
      return before;
    },
    onError: (_error, _changes, before) => queries.setQueryData(["settings"], before),
    onSettled: () => queries.invalidateQueries({ queryKey: ["settings"] }),
  });
  if (error) return <Notice tone="coral">{errorText(error)}</Notice>;
  if (!data) return <Notice>Cargando los ajustes…</Notice>;
  const topics = [...new Set([...Object.keys(TOPICS), ...data.topics])];
  const toggle = (topic: string) =>
    save.mutate({ topics: data.topics.includes(topic) ? data.topics.filter((t) => t !== topic) : [...data.topics, topic] });
  return (
    <>
      <Heading over={DEMO ? "En la demo, los cambios no se guardan" : "Se guardan solos, en este equipo"} title="Ajustes" />
      {save.error && <div className="mb-5"><Notice tone="coral">No se guardó el cambio. {errorText(save.error)}</Notice></div>}
      <div className="grid items-start gap-5 lg:grid-cols-[3fr_2fr]">
        <Card title="Tutor">
          <h3 className="font-semibold">Nivel</h3>
          <p className="mb-3 text-sm text-dim">El tutor ajusta su vocabulario y sus frases desde la próxima sesión.</p>
          <Options label="Nivel" options={LEVELS} value={data.level} onChange={(level) => save.mutate({ level })} />
          <h3 className="mt-6 font-semibold">Tiempo para pensar</h3>
          <p className="mb-3 text-sm text-dim">
            Cuánto espera el tutor en silencio si tu frase suena sin terminar. Si suena completa, responde enseguida.
            {data.pause_secs === null && ` Con tu nivel son ${data.auto_pause_secs.toLocaleString("es")} s.`} Vale desde la próxima sesión.
          </p>
          <Options
            label="Tiempo para pensar" options={PAUSES} value={data.pause_secs ?? 0}
            onChange={(seconds) => save.mutate({ pause_secs: seconds || null })}
          />
          <h3 className="mt-6 mb-3 font-semibold">Voz</h3>
          <Voices value={data.tutor_voice} onChange={(tutor_voice) => save.mutate({ tutor_voice })} />
          <h3 className="mt-6 font-semibold">Temas preferidos</h3>
          <p className="mb-3 text-sm text-dim">El tutor propone temas de esta lista cuando no eliges uno.</p>
          <div role="group" aria-label="Temas preferidos" className="flex flex-wrap gap-2">
            {topics.map((topic) => (
              <button
                key={topic} type="button" aria-pressed={data.topics.includes(topic)} onClick={() => toggle(topic)}
                className="rounded-full border border-line px-4 py-2 text-soft aria-pressed:border-mint-line aria-pressed:bg-mint-deep aria-pressed:text-text"
              >
                {topicLabel(topic)}
              </button>
            ))}
          </div>
        </Card>
        <div className="flex flex-col gap-5">
          <Card title="Pronunciación">
            <Threshold value={data.flag_threshold} onChange={(flag_threshold) => save.mutate({ flag_threshold })} />
          </Card>
          <Card title="Privacidad">
            <div className="flex items-center justify-between gap-5">
              <div>
                <p id="save-audio" className="font-semibold">Guardar el audio de mis frases</p>
                <p className="text-sm text-dim">
                  {data.save_audio ? "Encendido: tus frases se guardan en este equipo." : "Apagado: tu voz se procesa en memoria y se descarta."}
                </p>
              </div>
              <button
                type="button" role="switch" aria-checked={data.save_audio} aria-labelledby="save-audio"
                onClick={() => save.mutate({ save_audio: !data.save_audio })}
                className="group h-8 w-14 shrink-0 rounded-full border border-line bg-raised p-1 aria-checked:bg-mint"
              >
                <span className="block size-5.5 rounded-full bg-dim transition-transform group-aria-checked:translate-x-6 group-aria-checked:bg-on-mint" />
              </button>
            </div>
            <DeleteAudio />
          </Card>
        </div>
        {health && <Models health={health} />}
      </div>
    </>
  );
}
