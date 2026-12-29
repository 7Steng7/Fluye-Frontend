import { expect, it } from "vitest";
import { api } from "@/demo/api";
import { script } from "@/demo/voiceClient";
import { initial, reduce } from "@/features/practice/conversation";

it("plays the same conversation that the summary shows", async () => {
  const state = script().reduce((s, { event }) => reduce(s, { type: "event", event }), reduce(initial, { type: "start" }));
  const detail = await api.session((await api.startSession(null)).id);
  expect(state.turns.map((turn) => turn.text)).toEqual(detail.turns.map((turn) => turn.text));
  expect(state.turns.flatMap((turn) => turn.words ?? [])).toHaveLength(detail.summary.flagged_words);
});

it("searches and adds up the example sessions", async () => {
  expect((await api.sessions(20, "viajes", ["travel"])).total).toBe(1);
  expect((await api.sessions(20, "python", [])).total).toBe(1);
  const progress = await api.progress(8);
  expect(progress.sessions).toBe((await api.sessions(20, "", [])).total);
  expect(progress.weeks.every((week) => week.number >= 1 && week.number <= 53)).toBe(true);
});

it("shows corrections and a pause that follows the level", async () => {
  const detail = await api.session((await api.startSession(null)).id);
  expect(detail.turns.map((turn) => turn.correction).filter(Boolean)).toHaveLength(1);
  expect((await api.saveSettings({ level: "A2" })).auto_pause_secs).toBe(5);
  expect((await api.saveSettings({ level: "B1" })).auto_pause_secs).toBe(4);
});
