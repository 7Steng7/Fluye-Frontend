import { expect, it } from "vitest";
import { changes } from "@/shared/changes";

const show = (before: string, after: string) =>
  changes(before, after).map(({ kind, text }) => (kind === "same" ? text : kind === "removed" ? `[-${text}]` : `[+${text}]`)).join(" ");

it("shows what was replaced, removed and added", () => {
  expect(show("Last weekend I go home.", "Last weekend I went home.")).toBe("Last weekend I [-go] [+went] home.");
  expect(show("I am agree.", "I agree.")).toBe("I [-am] agree.");
  expect(show("I want go", "I want to go.")).toBe("I want [+to] go.");
  expect(show("yes i like it", "Yes, I like it.")).toBe("Yes, I like it.");
});
