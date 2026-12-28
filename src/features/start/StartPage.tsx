import { useEffect, useState } from "react";
import { openMicrophone } from "@/features/practice/voiceClient";
import type { Health, StepState } from "@/shared/api";
import { gigabytes } from "@/shared/format";
import { microphoneError, savedMicrophone, saveMicrophone, useLevels } from "@/shared/microphone";
import { Button, Card, Icon, Notice } from "@/shared/ui";

const STEPS = [
  { id: "speech_to_text", name: "Voz a texto", model: "Whisper large-v3-turbo" },
  { id: "tutor_voice", name: "Voz del tutor", model: "Kokoro" },
  { id: "pronunciation", name: "Pronunciación", model: "Wav2Vec2 de fonemas" },
  { id: "tutor", name: "Tutor", model: "Qwen 3.5 de 4B, con Ollama" },
];
const STATES: Record<StepState, string> = { waiting: "En espera", loading: "Cargando…", ready: "Listo", error: "Falló" };

function Step({ index, name, detail, state }: { index: number; name: string; detail: string; state: StepState }) {
  const circle = {
    ready: "bg-mint text-on-mint", loading: "border-2 border-mint text-mint animate-breathe",
    error: "border-2 border-coral text-coral", waiting: "border border-line text-dim",
  }[state];
  return (
    <li className={`flex items-center gap-4 rounded-3xl border px-5 py-3.5 ${state === "loading" ? "border-mint-line bg-mint-deep" : "border-line bg-ink/40"}`}>
      <span className={`grid size-10 shrink-0 place-items-center rounded-full font-mono ${circle}`}>
        {state === "ready" ? <Icon name="check" /> : state === "error" ? "!" : index}
      </span>
      <div className="flex-1"><p className="font-semibold">{name}</p><p className="text-sm text-soft">{detail}</p></div>
      <span className={`text-sm ${state === "ready" ? "text-mint" : state === "error" ? "text-coral" : "text-dim"}`}>{STATES[state]}</span>
    </li>
  );
}

function MicrophoneTest() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const levels = useLevels(stream, 19);

  useEffect(() => () => stream?.getTracks().forEach((track) => track.stop()), [stream]);

  const open = async (id: string | null) => {
    try {
      setStream(await openMicrophone(id));
      setError(null);
      // The names are only available after the permission.
      setDevices((await navigator.mediaDevices.enumerateDevices()).filter((device) => device.kind === "audioinput"));
    } catch (reason) {
      setError(microphoneError(reason));
    }
  };

  return (
    <>
      {devices.length > 0 ? (
        <label className="block text-sm text-soft">
          Micrófono
          <select
            className="mt-2 w-full rounded-full border border-line bg-ink px-5 py-3 text-base text-text"
            value={stream?.getAudioTracks()[0]?.getSettings().deviceId ?? ""}
            onChange={(event) => {
              saveMicrophone(event.target.value);
              void open(event.target.value);
            }}
          >
            {devices.map((device) => <option key={device.deviceId} value={device.deviceId}>{device.label || "Micrófono"}</option>)}
          </select>
        </label>
      ) : (
        <Button kind="line" className="w-full" onClick={() => void open(savedMicrophone())}><Icon name="mic" />Probar el micrófono</Button>
      )}
      <div aria-hidden="true" className="my-5 flex h-24 items-center justify-center gap-1.5 rounded-3xl bg-ink/60">
        {levels.map((level, index) => (
          <span key={index} style={{ height: 6 + level * 66 }} className={`w-2 rounded-full ${level > 0.08 ? "bg-mint" : "bg-mint-line"}`} />
        ))}
      </div>
      {error && <p role="alert" className="mb-4 text-coral">{error}</p>}
      <p className="text-soft">Di en voz alta: <em lang="en" className="text-text">“Three thin thieves thought a thousand thoughts.”</em></p>
      <p className="mt-3 text-sm text-dim">Si las barras se mueven, te oye bien. Usa audífonos para que el tutor no se escuche a sí mismo.</p>
    </>
  );
}

function help(health: Health): string {
  if (health.steps.tutor === "error") return "Falta el tutor. Abre Ollama y esta página seguirá sola. Si ya está abierto, reinicia el motor de Fluye.";
  return "No se pudo cargar un modelo. Revisa que sus archivos estén descargados, según la guía de instalación, y reinicia el motor de Fluye.";
}

export function StartPage({ health, offline, micTest, onStart }: {
  health: Health | null;
  offline: boolean;
  /** The first time, the user also tries the microphone. */
  micTest: boolean;
  onStart: () => void;
}) {
  const ready = health?.status === "ok" && !offline;
  const memory = health?.gpu_memory_mb;
  return (
    <main className={`mx-auto mt-10 grid gap-5 ${micTest ? "max-w-5xl md:grid-cols-[1.15fr_1fr]" : "max-w-xl"}`}>
      <Card>
        <h1 className="text-3xl font-bold tracking-tight">Preparando Fluye</h1>
        <p className="mt-2 mb-5 text-soft">Todo corre en este equipo: tu voz nunca sale de aquí. Suele tardar menos de un minuto.</p>
        {offline && <Notice tone="coral">No hay conexión con el motor de Fluye. Enciéndelo y esta página seguirá sola.</Notice>}
        {!offline && health && (
          <ol className="flex flex-col gap-3">
            <Step
              index={1} name="Tarjeta gráfica" state={memory ? "ready" : "error"}
              detail={memory ? `${health.gpu_name ?? "NVIDIA"} · ${gigabytes(memory.total)} GB` : "No se encontró una GPU NVIDIA"}
            />
            {STEPS.map((step, index) => (
              <Step key={step.id} index={index + 2} name={step.name} detail={step.model} state={health.steps[step.id] ?? "waiting"} />
            ))}
          </ol>
        )}
        {!offline && health?.status === "error" && <div className="mt-4"><Notice tone="coral">{help(health)}</Notice></div>}
      </Card>
      {micTest && (
        <Card title="Prueba tu micrófono" className="flex flex-col">
          <MicrophoneTest />
          <Button className="mt-auto w-full" disabled={!ready} onClick={onStart}>
            {ready ? "Empezar a practicar" : "Empezar a practicar · falta cargar"}
          </Button>
        </Card>
      )}
    </main>
  );
}
