import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, expect, it, vi } from "vitest";
import { App } from "@/app/App";
import type { VoiceEvent } from "@/features/practice/conversation";

const voice = vi.hoisted(() => ({ connect: vi.fn(), openMicrophone: vi.fn() }));
vi.mock("@/features/practice/voiceClient", () => voice);

const steps = { speech_to_text: "ready", tutor_voice: "ready", pronunciation: "ready", tutor: "ready" };
const flagged = {
  word: "think", start_ms: 0, end_ms: 9, expected: "θɪŋk", heard: "tɪŋk", sound_expected: "θ", sound_heard: "t", score: 40, flagged: true,
};
const session = { id: 5, started_at: "2026-12-27T15:00:00Z", ended_at: "2026-12-27T15:10:00Z", topic: "travel", level: "B1" };
const detail = {
  ...session, corrections_ready: true,
  summary: { duration_ms: 600_000, user_turns: 1, user_words: 3, user_speech_ms: 1200, response_ms: 1400, flagged_words: 1,
    sounds: [{ sound: "θ", heard: "t", count: 1, words: ["think"] }] },
  turns: [{ id: 9, speaker: "user", text: "I think so.", interrupted: false, words: [flagged], correction: null }],
};
let answers: Record<string, unknown>;
let calls: { method: string; path: string; body: unknown }[];

beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollTo = vi.fn();
  calls = [];
  answers = {
    "GET /health": { status: "ok", steps, models: {}, gpu_name: "RTX 3070", gpu_memory_mb: { used: 6144, total: 8192 } },
    "GET /settings": { level: "B1", tutor_voice: "af_heart", topics: ["travel"], save_audio: false, flag_threshold: 60, pause_secs: null, auto_pause_secs: 4 },
    "GET /sessions": { total: 1, items: [{ ...session, duration_ms: 600_000, flagged_words: 1 }] },
    "GET /sessions/5": detail,
    "POST /sessions": { ...session, ended_at: null },
    "POST /sessions/5/end": detail,
    "GET /progress": { practice_ms: 600_000, sessions: 1, response_ms: 1400, weeks: [{ start: "2026-12-21", number: 52, minutes: 10 }],
      words: [{ word: "think", count: 2 }], sounds: [{ sound: "θ", heard: "t", words: ["think"], before: null, now: 3.2, trend: null }] },
  };
  vi.stubGlobal("fetch", async (url: string, { method, body }: { method: string; body?: string }) => {
    const path = url.replace("/api/v1", "").split("?")[0] ?? "";
    calls.push({ method, path: url, body: body && JSON.parse(body) });
    const answer = method === "PUT" ? { ...(answers["GET /settings"] as object), ...JSON.parse(body ?? "{}") } : answers[`${method} ${path}`];
    if (method === "PUT") answers["GET /settings"] = answer;
    return new Response(JSON.stringify(answer ?? {}), { status: answer ? 200 : 500 });
  });
});

function open(path = "/", started = true) {
  if (started) localStorage.setItem("fluye.started", "1");
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></QueryClientProvider>);
  return userEvent.setup();
}

it("waits for the models and says what to do when the tutor fails", async () => {
  answers["GET /health"] = { status: "error", steps: { ...steps, tutor: "error" }, models: null, gpu_name: null, gpu_memory_mb: null };
  open("/", false);
  expect(await screen.findByText(/Abre Ollama/)).toBeVisible();
  expect(screen.getByRole("button", { name: /falta cargar/ })).toBeDisabled();
});

it("holds a conversation from the topic to the summary", async () => {
  let send: (event: VoiceEvent) => void = () => undefined;
  const close = vi.fn();
  voice.connect.mockImplementation(async (options) => {
    send = options.onEvent;
    return { close, mute: vi.fn() };
  });
  const user = open();
  await user.click(await screen.findByRole("button", { name: "Viajes" }));
  await user.click(screen.getByRole("button", { name: "Empezar a hablar" }));
  expect(await screen.findByText("Te escucho")).toBeVisible();
  expect(calls.find((call) => call.method === "POST")?.body).toEqual({ topic: "travel" });

  send({ type: "user-transcription", data: { text: "I think so.", final: true } });
  send({ type: "server-message", data: { event: "user-turn", turn_id: 9, text: "I think so." } });
  expect(await screen.findByText("Analizando tu pronunciación…")).toBeVisible();
  send({ type: "server-message", data: { event: "pronunciation", turn_id: 9, words: [flagged] } });
  expect(await screen.findByText(/punta de la lengua/)).toBeVisible();

  // The conversation goes on while looking at another page.
  await user.click(screen.getByRole("link", { name: "Ajustes" }));
  expect(close).not.toHaveBeenCalled();
  await user.click(screen.getByRole("link", { name: /Practicar/ }));
  await user.click(screen.getByRole("button", { name: "Terminar sesión" }));
  expect(await screen.findByRole("heading", { name: "Viajes, nivel B1" })).toBeVisible();
  expect(close).toHaveBeenCalled();
});

it("explains a microphone without permission and closes the session", async () => {
  voice.connect.mockRejectedValue(new DOMException("", "NotAllowedError"));
  const user = open();
  await user.click(await screen.findByRole("button", { name: "Empezar a hablar" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Permite el micrófono");
  await waitFor(() => expect(calls.some((call) => call.path.endsWith("/sessions/5/end"))).toBe(true));
});

it("shows the corrections, and says when they are still being written", async () => {
  const ended = { ...detail, ended_at: new Date().toISOString(), corrections_ready: false };
  answers["GET /sessions/5"] = ended;
  open("/sesion/5");
  expect(await screen.findByText("Revisando tus frases…")).toBeVisible();
  answers["GET /sessions/5"] = { ...ended, corrections_ready: true, turns: [{ ...detail.turns[0], correction: "I thought so." }] };
  expect(await screen.findByText("thought", {}, { timeout: 3000 })).toBeVisible();
  expect(screen.queryByText("Revisando tus frases…")).toBeNull();
});

it("opens the detail of a word in the history", async () => {
  const user = open("/historial");
  await user.click(await screen.findByRole("button", { name: "think" }));
  expect(screen.getByText(/esperado/)).toBeVisible();
  await user.type(screen.getByRole("searchbox"), "viajes");
  await waitFor(() => expect(calls.at(-1)?.path).toContain("topic=travel"));
});

it("does not call a trend with little data", async () => {
  open("/progreso");
  expect(await screen.findByText("pocos datos")).toBeVisible();
});

it("saves each setting when it changes and asks before deleting", async () => {
  const user = open("/ajustes");
  await user.click(await screen.findByRole("button", { name: "B2" }));
  await user.click(screen.getByRole("switch", { name: "Guardar el audio de mis frases" }));
  const saved = () => calls.filter((call) => call.method === "PUT").map((call) => call.body);
  await user.click(screen.getByRole("button", { name: "6 s" }));
  await user.click(screen.getByRole("button", { name: "Automático" }));
  await waitFor(() => expect(saved()).toEqual([{ level: "B2" }, { save_audio: true }, { pause_secs: 6 }, { pause_secs: null }]));
  await user.click(screen.getByRole("button", { name: "Borrar el audio guardado" }));
  expect(calls.some((call) => call.method === "DELETE")).toBe(false);
});
