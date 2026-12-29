import { useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useEffect, useReducer, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { connect, type VoiceClient } from "@/features/practice/voiceClient";
import { api } from "@/shared/api";
import { microphoneError, savedMicrophone } from "@/shared/microphone";
import { PracticeContext } from "./context";
import { initial, reduce } from "./conversation";

/** Keeps the conversation alive while the user looks at other pages. */
export function PracticeProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reduce, initial);
  const [topic, setTopic] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const [muted, setMuted] = useState(false);
  const client = useRef<VoiceClient | null>(null);
  const sessionId = useRef<number | null>(null);
  const queries = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => () => client.current?.close(), []);

  const refresh = () => {
    void queries.invalidateQueries({ queryKey: ["sessions"] });
    void queries.invalidateQueries({ queryKey: ["progress"] });
  };

  const start = async (chosen: string | null) => {
    dispatch({ type: "start" });
    setTopic(chosen);
    setMuted(false);
    let id: number | null = null;
    try {
      id = (await api.startSession(chosen)).id;
      sessionId.current = id;
      client.current = await connect({
        sessionId: id,
        deviceId: savedMicrophone(),
        onEvent: (event) => dispatch({ type: "event", event }),
        onLost: () => {
          client.current = null;
          dispatch({ type: "stop", error: "Se perdió la conexión con el tutor. Lo que hablaste quedó en el historial." });
          refresh();
        },
      });
      setStartedAt(Date.now());
      dispatch({ type: "connected" });
    } catch (error) {
      if (id !== null) api.endSession(id).catch(() => undefined);
      dispatch({ type: "stop", error: microphoneError(error) });
    }
  };

  const finish = async () => {
    client.current?.close();
    client.current = null;
    dispatch({ type: "stop" });
    const id = sessionId.current;
    if (id === null) return;
    // The backend also ends it when the connection closes: this only makes it immediate.
    await api.endSession(id).catch(() => undefined);
    refresh();
    await navigate(`/sesion/${id}`);
  };

  const toggleMute = () => {
    client.current?.mute(!muted);
    setMuted(!muted);
  };

  return (
    <PracticeContext value={{ state, topic, startedAt, muted, start, finish, toggleMute }}>{children}</PracticeContext>
  );
}
