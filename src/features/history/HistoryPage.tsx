import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useDeferredValue, useState } from "react";
import { Link, useParams } from "react-router";
import { api, type Word } from "@/shared/api";
import { clock, plural, when } from "@/shared/format";
import { Bubble, Phrase, WordDetail } from "@/shared/Phrase";
import { topicLabel, topicsNamed } from "@/shared/topics";
import { Button, buttonStyle, card, errorText, Heading, Icon, Notice } from "@/shared/ui";

const PAGE = 20;

function Detail({ id }: { id: number }) {
  const { data, error } = useQuery({ queryKey: ["sessions", id], queryFn: () => api.session(id) });
  const [open, setOpen] = useState<{ turn: number; word: Word } | null>(null);
  if (error) return <Notice tone="coral">{errorText(error)}</Notice>;
  if (!data) return <Notice>Cargando la conversación…</Notice>;
  const tag = "rounded-full bg-raised px-4 py-1.5 text-sm text-soft";
  return (
    <section className={`${card} p-6`} aria-label="Conversación elegida">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-dim">{when(data.started_at)} · {data.level}</p>
          <h2 className="text-xl font-semibold">{topicLabel(data.topic)}</h2>
        </div>
        <Link to={`/sesion/${id}`} className={buttonStyle("line")}>Ver resumen</Link>
      </div>
      <div className="my-5 flex flex-wrap gap-2">
        <span className={tag}>{clock(data.summary.duration_ms)} de duración</span>
        <span className={tag}>{plural(data.summary.user_words, "palabra", "palabras")}</span>
        {data.summary.flagged_words > 0 && (
          <span className="rounded-full bg-coral-deep px-4 py-1.5 text-sm text-coral">{data.summary.flagged_words} a revisar</span>
        )}
      </div>
      {data.turns.length === 0 && <p className="text-soft">En esta sesión no se dijo nada.</p>}
      <div className="flex flex-col gap-3">
        {data.turns.map((turn) => (
          <div key={turn.id} className="flex flex-col gap-2">
            <Bubble speaker={turn.speaker}>
              <Phrase
                text={turn.text} words={turn.words} selected={open?.word ?? null}
                onSelect={(word) => setOpen(open?.word === word ? null : { turn: turn.id, word })}
              />
            </Bubble>
            {open?.turn === turn.id && <WordDetail word={open.word} />}
          </div>
        ))}
      </div>
      {data.summary.flagged_words > 0 && (
        <p className="mt-5 text-sm text-dim">Las palabras subrayadas abren su detalle de pronunciación.</p>
      )}
    </section>
  );
}

export function HistoryPage() {
  const params = useParams();
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const text = useDeferredValue(search.trim());
  const { data, error } = useQuery({
    queryKey: ["sessions", "list", text, limit],
    queryFn: () => api.sessions(limit, text, topicsNamed(text)),
    placeholderData: keepPreviousData,
  });
  const selected = params.id ? Number(params.id) : data?.items[0]?.id;
  return (
    <>
      <Heading over={data ? plural(data.total, "sesión", "sesiones") : "Sesiones"} title="Historial">
        <label className="flex items-center gap-3 rounded-full border border-line bg-card px-5 py-3 text-dim focus-within:border-mint-line">
          <Icon name="search" />
          <span className="sr-only">Buscar una palabra o un tema</span>
          <input
            type="search" value={search} maxLength={100} placeholder="Buscar una palabra o un tema"
            onChange={(event) => setSearch(event.target.value)} className="w-64 max-w-full bg-transparent text-text outline-none"
          />
        </label>
      </Heading>
      {error && <Notice tone="coral">{errorText(error)}</Notice>}
      {data?.total === 0 && (
        <Notice>{text ? "Ninguna sesión contiene ese texto." : "Todavía no hay sesiones. Cuando practiques, quedarán aquí."}</Notice>
      )}
      {data && data.total > 0 && (
        <div className="grid items-start gap-5 lg:grid-cols-[2fr_3fr]">
          <div>
            <ul className="flex flex-col gap-3">
              {data.items.map((session) => (
                <li key={session.id}>
                  <Link
                    to={`/historial/${session.id}`} aria-current={session.id === selected ? "true" : undefined}
                    className={`${card} flex items-center gap-5 px-5 py-4 hover:border-mint-line aria-[current=true]:border-mint-line aria-[current=true]:bg-mint-deep`}
                  >
                    <span className="flex-1">
                      <span className="block text-sm text-dim">{when(session.started_at)}</span>
                      <span className="font-semibold">{topicLabel(session.topic)}</span>
                    </span>
                    <span className="text-right text-sm text-soft">
                      <span className="block font-mono text-base text-text">{clock(session.duration_ms)}</span>duración
                    </span>
                    <span className="text-right text-sm text-soft">
                      <span className="block font-mono text-base text-coral">{session.flagged_words}</span>a revisar
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {data.items.length < data.total && limit < 100 && (
              <Button kind="line" className="mt-4 w-full" onClick={() => setLimit(Math.min(100, limit + PAGE))}>Ver más</Button>
            )}
          </div>
          {selected !== undefined && <Detail key={selected} id={selected} />}
        </div>
      )}
    </>
  );
}
