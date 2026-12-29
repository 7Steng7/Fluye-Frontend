import type { VoiceEvent } from "../features/practice/conversation";
import { sessions } from "./data";

type Real = typeof import("../features/practice/voiceClient");

export const openMicrophone: Real["openMicrophone"] = async () => new MediaStream();

const server = (data: Record<string, unknown>): VoiceEvent => ({ type: "server-message", data });

/** The example conversation as the events that the backend would send, with their waits in ms. */
export function script(): { wait: number; event: VoiceEvent }[] {
  return (sessions[0]?.turns ?? []).flatMap(({ id, speaker, text, words }, index) => {
    const speech = 900 + text.length * 45;
    if (speaker === "user") {
      return [
        { wait: 1200, event: { type: "user-started-speaking" } },
        { wait: speech, event: { type: "user-stopped-speaking" } },
        { wait: 400, event: { type: "user-transcription", data: { text, final: true } } },
        { wait: 0, event: server({ event: "user-turn", turn_id: id, text }) },
        { wait: 700, event: server({ event: "pronunciation", turn_id: id, words }) },
      ];
    }
    return [
      { wait: 400, event: { type: "bot-llm-started" } },
      ...(index ? [{ wait: 0, event: server({ event: "turn-timings", total_ms: 1350 + 30 * index, stages: { transcription: 210 } }) }] : []),
      { wait: 0, event: { type: "bot-started-speaking" } },
      { wait: 0, event: server({ event: "tutor-text", text }) },
      { wait: speech, event: { type: "bot-stopped-speaking" } },
    ];
  });
}

/** Plays the example conversation. There is no microphone, sound or network. */
export const connect: Real["connect"] = async ({ onEvent }) => {
  let at = 0;
  const timers = script().map(({ wait, event }) => setTimeout(() => onEvent(event), (at += wait)));
  return { mute: () => undefined, close: () => timers.forEach(clearTimeout) };
};
