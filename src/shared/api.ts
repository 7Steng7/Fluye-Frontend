export type Level = "A2" | "B1" | "B2" | "C1";
export type StepState = "waiting" | "loading" | "ready" | "error";
export type Trend = "better" | "same" | "worse";

export interface Word {
  word: string;
  start_ms: number;
  end_ms: number;
  expected: string;
  heard: string;
  sound_expected: string | null;
  sound_heard: string | null;
  score: number;
  flagged: boolean;
}
export interface Sound { sound: string; heard: string; count: number; words: string[] }
export interface Session { id: number; started_at: string; ended_at: string | null; topic: string | null; level: Level }
export interface SessionItem extends Session { duration_ms: number; flagged_words: number }
export interface SessionList { total: number; items: SessionItem[] }
export interface Turn {
  id: number;
  speaker: "user" | "tutor";
  text: string;
  interrupted: boolean;
  words: Word[];
  /** The phrase without its mistakes, or null when there were none. */
  correction: string | null;
}
export interface SessionDetail extends Session {
  corrections_ready: boolean;
  summary: {
    duration_ms: number;
    user_turns: number;
    user_words: number;
    user_speech_ms: number;
    response_ms: number | null;
    flagged_words: number;
    sounds: Sound[];
  };
  turns: Turn[];
}
export interface Settings {
  level: Level;
  tutor_voice: string;
  topics: string[];
  save_audio: boolean;
  flag_threshold: number;
  /** Longest pause inside a phrase. Null: it depends on the level. */
  pause_secs: number | null;
  auto_pause_secs: number;
}
export interface SoundTrend {
  sound: string;
  heard: string;
  words: string[];
  before: number | null;
  now: number | null;
  trend: Trend | null;
}
export interface Progress {
  practice_ms: number;
  sessions: number;
  response_ms: number | null;
  weeks: { start: string; number: number; minutes: number }[];
  words: { word: string; count: number }[];
  sounds: SoundTrend[];
}
export interface Health {
  status: "ok" | "loading" | "error";
  steps: Record<string, StepState>;
  models: { whisper: string; llm: string } | null;
  gpu_name: string | null;
  gpu_memory_mb: { used: number; total: number } | null;
}

export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      headers: body === undefined ? {} : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "No hay conexión con el motor de Fluye.");
  }
  if (!response.ok) throw new ApiError(response.status, `El motor de Fluye respondió con un error (${response.status}).`);
  return (await response.json()) as T;
}

export const api = {
  health: () => call<Health>("GET", "/health"),
  settings: () => call<Settings>("GET", "/settings"),
  saveSettings: (changes: Partial<Settings>) => call<Settings>("PUT", "/settings", changes),
  startSession: (topic: string | null) => call<Session>("POST", "/sessions", { topic }),
  endSession: (id: number) => call<SessionDetail>("POST", `/sessions/${id}/end`),
  session: (id: number) => call<SessionDetail>("GET", `/sessions/${id}`),
  sessions: (limit: number, text: string, topics: string[]) => {
    const query = new URLSearchParams({ limit: String(limit), q: text });
    for (const topic of topics) query.append("topic", topic);
    return call<SessionList>("GET", `/sessions?${query}`);
  },
  progress: (weeks: number | null) => call<Progress>("GET", `/progress${weeks ? `?weeks=${weeks}` : ""}`),
  deleteAudio: () => call<{ deleted: number }>("DELETE", "/audio"),
  offer: (offer: RTCSessionDescription, sessionId: number) =>
    call<{ sdp: string; type: RTCSdpType }>("POST", "/rtc/offer", {
      sdp: offer.sdp,
      type: offer.type,
      request_data: { session_id: sessionId },
    }),
};
