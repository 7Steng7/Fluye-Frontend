import type { api as Real, Health, SessionDetail, Settings } from "../shared/api";
import { item, progress, sessions, settings } from "./data";

export type * from "../shared/api";

const health: Health = {
  status: "ok",
  steps: { speech_to_text: "ready", tutor_voice: "ready", pronunciation: "ready", tutor: "ready" },
  models: { whisper: "large-v3-turbo", llm: "fluye-qwen3.5-4b" },
  gpu_name: "NVIDIA GeForce RTX 3070",
  gpu_memory_mb: { used: 6040, total: 8192 },
};
const AUTO_PAUSE = { A2: 5, B1: 4, B2: 2.5, C1: 1.5 };
let current = settings;

function find(id: number): SessionDetail {
  const session = sessions.find((one) => one.id === id);
  if (!session) throw new Error("Esa sesión no existe en la demo.");
  return session;
}

/** Same functions as the real one, answered with the example data. Nothing leaves the page or is kept. */
export const api: Omit<typeof Real, "offer"> = {
  health: async () => health,
  settings: async () => current,
  saveSettings: async (changes: Partial<Settings>) => {
    const next = { ...current, ...changes };
    return (current = { ...next, auto_pause_secs: AUTO_PAUSE[next.level] });
  },
  startSession: async () => find(sessions.length),
  endSession: async (id) => find(id),
  session: async (id) => find(id),
  sessions: async (limit, text, topics) => {
    const wanted = text.toLowerCase();
    const found = sessions.filter(({ topic, turns }) =>
      topics.includes(topic ?? "") || turns.some((turn) => turn.text.toLowerCase().includes(wanted)));
    return { total: found.length, items: found.slice(0, limit).map(item) };
  },
  progress: async (weeks) => progress(weeks ?? 7),
  deleteAudio: async () => ({ deleted: 0 }),
};
