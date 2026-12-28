import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api, type Progress, type Trend } from "@/shared/api";
import { number, plural, practiceTime, seconds } from "@/shared/format";
import { soundName } from "@/shared/sounds";
import { Card, errorText, Heading, Notice, Options, Stat } from "@/shared/ui";

const PERIODS = [
  { value: 4, label: "4 semanas" },
  { value: 8, label: "8 semanas" },
  { value: 0, label: "Todo" },
] as const;
const TRENDS: Record<Trend, [text: string, style: string]> = {
  better: ["▼ mejora", "text-mint"],
  same: ["＝ sin cambio", "text-amber"],
  worse: ["▲ más errores", "text-coral"],
};

function Weeks({ weeks }: { weeks: Progress["weeks"] }) {
  const most = Math.max(1, ...weeks.map((week) => week.minutes));
  return (
    <ol className="flex h-64 items-end gap-3 overflow-x-auto" aria-label="Minutos por semana">
      {weeks.map((week, index) => (
        <li key={week.start} className="flex h-full min-w-9 flex-1 flex-col items-center justify-end gap-2">
          <span className="font-mono text-xs text-soft">{week.minutes}<span className="sr-only"> minutos, semana </span></span>
          <span
            aria-hidden="true" style={{ height: `${(week.minutes / most) * 78}%` }}
            className={`min-h-1 w-full max-w-14 rounded-t-xl rounded-b-sm ${index === weeks.length - 1 ? "bg-mint" : "bg-mint-line"}`}
          />
          <span className="text-xs text-dim">S{week.number}</span>
        </li>
      ))}
    </ol>
  );
}

function Words({ words }: { words: Progress["words"] }) {
  const most = words[0]?.count ?? 1;
  if (!words.length) return <p className="text-soft">Todavía no hay palabras marcadas.</p>;
  return (
    <ul className="flex flex-col gap-4">
      {words.map(({ word, count }) => (
        <li key={word} className="grid grid-cols-[6rem_1fr_2.5rem] items-center gap-3">
          <span lang="en" className="truncate">{word}</span>
          <span aria-hidden="true" className="h-2.5 rounded-full bg-raised">
            <span className="block h-full rounded-full bg-coral" style={{ width: `${(100 * count) / most}%` }} />
          </span>
          <span className="text-right font-mono text-soft">{count}</span>
        </li>
      ))}
    </ul>
  );
}

function Sounds({ sounds }: { sounds: Progress["sounds"] }) {
  if (!sounds.length) return <p className="text-soft">Aparecerán cuando se marque alguna palabra.</p>;
  const rate = (value: number | null) => (value === null ? "—" : number(value));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-xl">
        <thead className="text-xs tracking-wider text-dim uppercase">
          <tr className="*:pb-3 *:font-normal">
            <th scope="col" className="text-left">Sonido</th><th scope="col" className="text-left">Ejemplos</th>
            <th scope="col" className="text-right">Primera mitad</th><th scope="col" className="text-right">Segunda mitad</th>
            <th scope="col" className="text-right">Tendencia</th>
          </tr>
        </thead>
        <tbody>
          {sounds.map((sound) => {
            const [text, style] = sound.trend ? TRENDS[sound.trend] : ["pocos datos", "text-dim"];
            return (
              <tr key={sound.sound || `+${sound.heard}`} className="border-t border-line *:py-3.5">
                <th scope="row" className="text-left font-normal">
                  <span className="grid size-11 place-items-center rounded-full bg-coral-deep font-mono text-coral">
                    {soundName(sound.sound, sound.heard, sound.words)}
                  </span>
                </th>
                <td lang="en" className="text-soft">{sound.words.join(", ")}</td>
                <td className="text-right font-mono text-dim">{rate(sound.before)}</td>
                <td className="text-right font-mono">{rate(sound.now)}</td>
                <td className={`text-right text-sm ${style}`}>{text}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-4 text-sm text-dim">
        Errores marcados por cada 100 palabras dichas, en cada mitad del periodo. La tendencia necesita al menos 5 errores en total y 100 palabras en cada mitad.
      </p>
    </div>
  );
}

export function ProgressPage() {
  const [period, setPeriod] = useState<number>(8);
  const { data, error } = useQuery({
    queryKey: ["progress", period],
    queryFn: () => api.progress(period || null),
    placeholderData: keepPreviousData,
  });
  return (
    <>
      <Heading over={period ? `Últimas ${period} semanas` : "Desde la primera sesión"} title="Progreso">
        <Options label="Periodo" options={PERIODS} value={period} onChange={setPeriod} />
      </Heading>
      {error && <Notice tone="coral">{errorText(error)}</Notice>}
      {data?.sessions === 0 && <Notice>No hay sesiones en este periodo. Practica unos minutos y vuelve.</Notice>}
      {data && data.sessions > 0 && (
        <div className="flex flex-col gap-5">
          <dl className="grid gap-3 sm:grid-cols-3">
            <Stat value={practiceTime(data.practice_ms)} label="de práctica" />
            <Stat value={String(data.sessions)} label={plural(data.sessions, "sesión", "sesiones").replace(/^\d+ /, "")} />
            <Stat value={seconds(data.response_ms)} label="respuesta media del tutor" />
          </dl>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card title="Minutos por semana"><Weeks weeks={data.weeks} /></Card>
            <Card title="Palabras más marcadas"><Words words={data.words} /></Card>
          </div>
          <Card title="Sonidos con más errores"><Sounds sounds={data.sounds} /></Card>
        </div>
      )}
    </>
  );
}
