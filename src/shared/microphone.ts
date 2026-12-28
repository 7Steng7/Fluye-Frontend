import { useEffect, useRef, useState } from "react";

const KEY = "fluye.microphone";

export const savedMicrophone = () => localStorage.getItem(KEY);
export const saveMicrophone = (id: string) => localStorage.setItem(KEY, id);

export function microphoneError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError") return "Permite el micrófono en el navegador y vuelve a intentar.";
  if (name === "NotFoundError") return "No se encontró ningún micrófono. Conecta uno y vuelve a intentar.";
  if (name === "NotReadableError") return "Otra aplicación está usando el micrófono. Ciérrala y vuelve a intentar.";
  return error instanceof Error ? error.message : "No se pudo abrir el micrófono.";
}

/** Volume of a microphone in bars from 0 to 1. The audio is measured and discarded. */
export function useLevels(stream: MediaStream | null, bars: number): number[] {
  const [levels, setLevels] = useState<number[]>([]);
  const frame = useRef(0);
  useEffect(() => {
    if (!stream) return;
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    let last = 0;
    const measure = (now: number) => {
      frame.current = requestAnimationFrame(measure);
      if (now - last < 60) return;
      last = now;
      analyser.getByteTimeDomainData(samples);
      const peak = samples.reduce((max, value) => Math.max(max, Math.abs(value - 128)), 0) / 128;
      setLevels((old) => [...old, Math.min(1, peak * 2)].slice(-bars));
    };
    frame.current = requestAnimationFrame(measure);
    return () => {
      cancelAnimationFrame(frame.current);
      void context.close();
    };
  }, [stream, bars]);
  return stream ? [...Array<number>(Math.max(0, bars - levels.length)).fill(0), ...levels] : Array<number>(bars).fill(0);
}
