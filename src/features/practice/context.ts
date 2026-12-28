import { createContext, useContext } from "react";
import type { Conversation } from "./conversation";

export interface Practice {
  state: Conversation;
  topic: string | null;
  startedAt: number;
  muted: boolean;
  start: (topic: string | null) => Promise<void>;
  finish: () => Promise<void>;
  toggleMute: () => void;
}

export const PracticeContext = createContext<Practice | null>(null);

export function usePractice(): Practice {
  const practice = useContext(PracticeContext);
  if (!practice) throw new Error("usePractice needs a PracticeProvider");
  return practice;
}
