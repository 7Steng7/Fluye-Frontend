import { api } from "@/shared/api";
import type { VoiceEvent } from "./conversation";

/**
 * WebRTC connection with the tutor (ADR 0019). The official client of Pipecat is not used because
 * it brings a library that downloads code from the internet and reports errors to a third party.
 */
export interface VoiceClient {
  mute: (muted: boolean) => void;
  close: () => void;
}

interface Options {
  sessionId: number;
  deviceId: string | null;
  onEvent: (event: VoiceEvent) => void;
  /** The connection ended without anyone calling `close`. */
  onLost: () => void;
}

export function openMicrophone(deviceId: string | null): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({
    audio: {
      // "ideal": if that microphone was unplugged, the default one is used.
      deviceId: deviceId ? { ideal: deviceId } : undefined,
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });
}

export async function connect({ sessionId, deviceId, onEvent, onLost }: Options): Promise<VoiceClient> {
  const microphone = await openMicrophone(deviceId);
  const peer = new RTCPeerConnection();
  const voice = new Audio();
  voice.autoplay = true;
  let ping: ReturnType<typeof setInterval> | undefined;
  let closed = false;

  const close = () => {
    closed = true;
    clearInterval(ping);
    for (const track of microphone.getTracks()) track.stop();
    voice.srcObject = null;
    peer.close();
  };
  const lost = () => {
    if (closed) return;
    close();
    onLost();
  };

  try {
    const channel = peer.createDataChannel("chat", { ordered: true });
    channel.onopen = () => {
      const about = { library: "fluye" };
      channel.send(JSON.stringify({
        label: "rtvi-ai", type: "client-ready", id: crypto.randomUUID(), data: { version: "2.0.0", about },
      }));
      ping = setInterval(() => {
        if (channel.readyState === "open") channel.send("ping");
      }, 1000);
    };
    channel.onmessage = ({ data }: MessageEvent<string>) => {
      const message = JSON.parse(data);
      if (message.label === "rtvi-ai") onEvent(message);
      else if (message.type === "signalling" && message.message?.type === "peerLeft") lost();
    };
    peer.ontrack = ({ track }) => {
      voice.srcObject = new MediaStream([track]);
    };
    peer.onconnectionstatechange = () => {
      if (peer.connectionState === "failed") lost();
    };
    for (const track of microphone.getAudioTracks()) {
      track.onended = lost;
      peer.addTransceiver(track, { direction: "sendrecv" });
    }
    await peer.setLocalDescription(await peer.createOffer());
    // The backend expects every address in the offer.
    await new Promise<void>((done) => {
      const check = () => {
        if (peer.iceGatheringState === "complete") done();
      };
      peer.onicegatheringstatechange = check;
      check();
    });
    if (!peer.localDescription) throw new Error("no offer");
    await peer.setRemoteDescription(await api.offer(peer.localDescription, sessionId));
  } catch (error) {
    close();
    throw error;
  }
  return {
    close,
    mute: (muted) => {
      for (const track of microphone.getAudioTracks()) track.enabled = !muted;
    },
  };
}
