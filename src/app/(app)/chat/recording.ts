// Merekam mikrofon di browser, lalu mengubahnya menjadi WAV 16 kHz mono. Format bawaan tiap browser berbeda-beda,
// dan sebagian tidak bisa dibaca Gemini.

const RATE = 16_000;
/** Di bawah puncak ini rekamannya dianggap hening. */
const SILENT_PEAK = 0.02;

export type Recording = {
  /** Kerasnya suara saat ini, 0 sampai 1. */
  level: () => number;
  /** Selesai merekam. null berarti tidak ada suara yang terdengar. */
  stop: () => Promise<Blob | null>;
  /** Berhenti dan buang rekamannya. */
  cancel: () => void;
};

export async function startRecording(): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  const context = new AudioContext();
  const release = () => {
    stream.getTracks().forEach((track) => track.stop());
    if (context.state !== "closed") void context.close();
  };
  try {
    const analyser = context.createAnalyser();
    context.createMediaStreamSource(stream).connect(analyser);
    void context.resume();
    const wave = new Float32Array(analyser.fftSize);

    const recorder = new MediaRecorder(stream);
    const parts: Blob[] = [];
    recorder.ondataavailable = (e) => parts.push(e.data);
    const finished = new Promise<void>((resolve) => recorder.addEventListener("stop", () => resolve(), { once: true }));
    recorder.start();

    return {
      level: () => {
        analyser.getFloatTimeDomainData(wave);
        const decibel = 20 * Math.log10(Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length) || 1e-8);
        return Math.min(1, Math.max(0, (decibel + 55) / 45));
      },
      stop: async () => {
        // Sudah berhenti sendiri bila mikrofonnya dicabut.
        if (recorder.state !== "inactive") recorder.stop();
        await finished;
        release();
        const recorded = new Blob(parts);
        return recorded.size > 0 ? toWav(await recorded.arrayBuffer()) : null;
      },
      cancel: () => {
        if (recorder.state !== "inactive") recorder.stop();
        release();
      },
    };
  } catch (e) {
    release();
    throw e;
  }
}

async function toWav(recorded: ArrayBuffer): Promise<Blob | null> {
  // decodeAudioData sekaligus menyesuaikan suaranya ke laju konteks ini.
  const audio = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(recorded);
  const channels = Array.from({ length: audio.numberOfChannels }, (_, i) => audio.getChannelData(i));
  const view = new DataView(new ArrayBuffer(44 + audio.length * 2));
  let peak = 0;
  for (let i = 0; i < audio.length; i++) {
    const sample = Math.min(1, Math.max(-1, channels.reduce((sum, channel) => sum + channel[i], 0) / channels.length));
    peak = Math.max(peak, Math.abs(sample));
    view.setInt16(44 + i * 2, sample * 0x7fff, true);
  }
  if (peak < SILENT_PEAK) return null;

  const text = (at: number, value: string) => [...value].forEach((char, i) => view.setUint8(at + i, char.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + audio.length * 2, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, audio.length * 2, true);
  return new Blob([view], { type: "audio/wav" });
}
