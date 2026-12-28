import { describe, expect, it } from "vitest";
import type { Word } from "@/shared/api";
import { clock, practiceTime, when } from "@/shared/format";
import { linkWords, soundName, tip } from "@/shared/sounds";
import { topicLabel, topicsNamed } from "@/shared/topics";

const word = (text: string, extra: Partial<Word> = {}): Word => ({
  word: text, start_ms: 0, end_ms: 1, expected: "", heard: "", sound_expected: null, sound_heard: null, score: 50, flagged: true, ...extra,
});

describe("words of a phrase", () => {
  it("links each word once and in order, skipping the ones without analysis", () => {
    const pieces = linkWords("I think, you think so.", [word("think", { score: 40 }), word("think", { score: 90 }), word("so")]);
    expect(pieces.map((p) => p.text).join("")).toBe("I think, you think so.");
    expect(pieces.filter((p) => p.word).map((p) => [p.text, p.word?.score])).toEqual([["think,", 40], ["think", 90], ["so.", 50]]);
  });
});

describe("tips", () => {
  it("explains the sound that was expected, added or lost", () => {
    expect(tip(word("think", { sound_expected: "θ", sound_heard: "t" }))).toContain("lengua entre los dientes");
    expect(tip(word("worked", { sound_expected: "", sound_heard: "ɛ" }))).toContain("-ed");
    expect(tip(word("school", { sound_expected: "", sound_heard: "ɛ" }))).toContain("«s»");
    expect(tip(word("last", { sound_expected: "t", sound_heard: "" }))).toBe("Faltó el sonido /t/.");
    expect(soundName("", "ɛ", ["worked", "walked"])).toBe("-ed");
  });
});

describe("formats", () => {
  it("writes times", () => {
    expect([clock(750_000), clock(5_000), clock(3_725_000)]).toEqual(["12:30", "0:05", "1:02:05"]);
    expect([practiceTime(36_720_000), practiceTime(600_000)]).toEqual(["10 h 12 min", "10 min"]);
    const now = new Date(2026, 11, 27, 20);
    expect(when(new Date(2026, 11, 27, 18, 20).toISOString(), now)).toBe("Hoy · 18:20");
    expect(when(new Date(2026, 11, 26, 9, 5).toISOString(), now)).toBe("Ayer · 09:05");
  });
  it("finds topics by their Spanish name", () => {
    expect(topicsNamed("pelicu")).toEqual(["movies"]);
    expect(topicsNamed(" ")).toEqual([]);
    expect([topicLabel(null), topicLabel("travel"), topicLabel("gardening")]).toEqual(["Conversación libre", "Viajes", "gardening"]);
  });
});
