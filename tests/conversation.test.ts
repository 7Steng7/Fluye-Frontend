import { describe, expect, it } from "vitest";
import { type Conversation, initial, reduce } from "@/features/practice/conversation";

const word = { word: "think", expected: "θɪŋk", heard: "tɪŋk", score: 54, flagged: true };
const say = (text: string) => ({ type: "user-transcription", data: { text, final: true } });
const server = (data: object) => ({ type: "server-message", data: data as Record<string, unknown> });
const tutor = (text: string) => server({ event: "tutor-text", text });

function play(events: { type: string; data?: Record<string, unknown> }[], from: Conversation = reduce(initial, { type: "start" })) {
  return events.reduce((state, event) => reduce(state, { type: "event", event }), from);
}
const lines = (state: Conversation) => state.turns.map((turn) => `${turn.speaker}: ${turn.text}`);

describe("conversation", () => {
  it("joins the pieces of each voice and separates the turns", () => {
    const state = play([tutor("Hi!"), tutor("How are you?"), say("I am"), say("fine."),
      server({ event: "user-turn", turn_id: 7, text: "I am fine." }), { type: "bot-llm-started" }, tutor("Great!")]);
    expect(lines(state)).toEqual(["tutor: Hi! How are you?", "user: I am fine.", "tutor: Great!"]);
  });

  it("puts the analysis in its phrase, even if the user already said another one", () => {
    const state = play([say("I think so."), server({ event: "user-turn", turn_id: 7, text: "I think so." }), tutor("Ok."),
      say("Yes."), server({ event: "pronunciation", turn_id: 7, words: [word] })]);
    expect(state.turns[0]?.words).toEqual([word]);
    expect(state.turns[2]?.words).toBeNull();
  });

  it("does not mix two phrases of the user without an answer between them", () => {
    const state = play([say("One."), server({ event: "user-turn", turn_id: 1, text: "One." }), say("Two."),
      server({ event: "user-turn", turn_id: 2, text: "Two." })]);
    expect(state.turns.map((turn) => [turn.text, turn.turnId])).toEqual([["One.", 1], ["Two.", 2]]);
  });

  it("starts a new bubble after an interruption", () => {
    const state = play([tutor("Let me tell"), { type: "bot-interrupted" }, tutor("Sure.")]);
    expect(lines(state)).toEqual(["tutor: Let me tell", "tutor: Sure."]);
  });

  it("follows who is speaking and ignores the timings of the greeting", () => {
    let state = play([{ type: "bot-started-speaking" }, server({ event: "turn-timings", total_ms: 300, stages: { pipeline: 300 } })]);
    expect([state.status, state.responseMs]).toEqual(["speaking", null]);
    state = play([{ type: "bot-stopped-speaking" }, { type: "user-stopped-speaking" },
      server({ event: "turn-timings", total_ms: 1300, stages: { transcription: 200 } })], state);
    expect([state.status, state.responseMs]).toEqual(["thinking", 1300]);
  });

  it("ignores what arrives after it ends", () => {
    const ended = reduce(play([tutor("Hi!")]), { type: "stop" });
    expect(play([tutor("late")], ended)).toBe(ended);
  });
});
