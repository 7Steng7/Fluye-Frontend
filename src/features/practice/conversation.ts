import type { Word } from "@/shared/api";

/** A message of the RTVI protocol, as Pipecat sends it. */
export interface VoiceEvent { type: string; data?: Record<string, unknown> }

export interface LiveTurn {
  key: number;
  speaker: "user" | "tutor";
  text: string;
  /** The tutor is still saying it, or more of the user's phrase may come. */
  open: boolean;
  turnId: number | null;
  /** Null until the analysis arrives. */
  words: Word[] | null;
}

export type Status = "idle" | "connecting" | "listening" | "thinking" | "speaking";

export interface Conversation {
  status: Status;
  error: string | null;
  turns: LiveTurn[];
  responseMs: number | null;
}

export type Action =
  | { type: "start" }
  | { type: "connected" }
  | { type: "stop"; error?: string }
  | { type: "event"; event: VoiceEvent };

export const initial: Conversation = { status: "idle", error: null, turns: [], responseMs: null };

function append(turns: LiveTurn[], speaker: LiveTurn["speaker"], text: string): LiveTurn[] {
  const last = turns.at(-1);
  if (last?.speaker === speaker && last.open) {
    return [...turns.slice(0, -1), { ...last, text: `${last.text} ${text}`.trim() }];
  }
  return [...turns, { key: turns.length, speaker, text, open: true, turnId: null, words: null }];
}

const close = (turns: LiveTurn[], speaker: LiveTurn["speaker"]) =>
  turns.map((turn) => (turn.open && turn.speaker === speaker ? { ...turn, open: false } : turn));

/** The final text of the user's phrase, with the id that its analysis will bring. */
function confirm(turns: LiveTurn[], turnId: number, text: string): LiveTurn[] {
  const index = turns.findLastIndex((turn) => turn.speaker === "user" && turn.turnId === null);
  if (index === -1) {
    return [...turns, { key: turns.length, speaker: "user", text, open: false, turnId, words: null }];
  }
  return turns.map((turn, i) => (i === index ? { ...turn, text, turnId, open: false } : turn));
}

function receive(state: Conversation, { type, data = {} }: VoiceEvent): Conversation {
  const text = typeof data.text === "string" ? data.text.trim() : "";
  switch (type) {
    case "user-transcription":
      return data.final && text ? { ...state, turns: append(state.turns, "user", text) } : state;
    case "user-started-speaking":
      return { ...state, status: "listening" };
    case "user-stopped-speaking":
      return state.status === "speaking" ? state : { ...state, status: "thinking" };
    case "bot-llm-started":
    case "bot-interrupted":
      return { ...state, turns: close(state.turns, "tutor") };
    case "bot-started-speaking":
      return { ...state, status: "speaking" };
    case "bot-stopped-speaking":
      return { ...state, status: "listening" };
    case "server-message":
      break;
    default:
      return state;
  }
  if (data.event === "tutor-text") return { ...state, turns: append(state.turns, "tutor", text) };
  if (data.event === "user-turn") return { ...state, turns: confirm(state.turns, data.turn_id as number, text) };
  if (data.event === "pronunciation") {
    const turns = state.turns.map((turn) => (turn.turnId === data.turn_id ? { ...turn, words: data.words as Word[] } : turn));
    return { ...state, turns };
  }
  // The greeting also has timings, but it answers nobody.
  if (data.event === "turn-timings" && "transcription" in (data.stages as object)) {
    return { ...state, responseMs: data.total_ms as number };
  }
  return state;
}

export function reduce(state: Conversation, action: Action): Conversation {
  switch (action.type) {
    case "start":
      return { ...initial, status: "connecting" };
    case "connected":
      return state.status === "connecting" ? { ...state, status: "listening" } : state;
    case "stop":
      return { ...state, status: "idle", error: action.error ?? null };
    case "event":
      return state.status === "idle" ? state : receive(state, action.event);
  }
}
