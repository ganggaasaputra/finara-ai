"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Locale } from "@/lib/i18n/config";
import { useLocale } from "@/lib/i18n/provider";
import { sentences, speechText } from "@/lib/speech-text";

/** Android menulis bahasanya "id_ID", dan sebagian versi lama memakai kode "in". */
const LANGUAGE: Record<Locale, RegExp> = { id: /^(id|in)([-_]|$)/i, en: /^en([-_]|$)/i };

const synth = () => (typeof window === "undefined" ? undefined : window.speechSynthesis);

/** Suara di perangkat didahulukan. Yang lain mengirim teksnya ke pembuat browser untuk dibacakan. */
function voiceFor(locale: Locale) {
  const voices = synth()?.getVoices().filter((voice) => LANGUAGE[locale].test(voice.lang)) ?? [];
  return voices.find((voice) => voice.localService) ?? voices[0];
}

function onVoices(changed: () => void) {
  synth()?.addEventListener?.("voiceschanged", changed);
  return () => synth()?.removeEventListener?.("voiceschanged", changed);
}

/** Membacakan jawaban dengan suara bawaan browser. `ready` false bila browser tidak punya suara untuk bahasa ini. */
export function useSpeech() {
  const locale = useLocale();
  const ready = useSyncExternalStore(onVoices, () => voiceFor(locale) !== undefined, () => false);
  const [speaking, setSpeaking] = useState<number | null>(null);
  const turn = useRef(0);
  // Chrome bisa membuang ucapan yang tidak dipegang siapa pun sebelum selesai dibacakan.
  const queue = useRef<SpeechSynthesisUtterance[]>([]);

  function stop() {
    turn.current += 1;
    queue.current = [];
    synth()?.cancel();
    setSpeaking(null);
  }

  function speak(message: number, text: string) {
    stop();
    const voice = voiceFor(locale);
    const parts = sentences(speechText(text));
    if (!voice || parts.length === 0) return;
    const mine = turn.current;
    const finished = () => {
      if (turn.current === mine) setSpeaking(null);
    };
    queue.current = parts.map((part) => Object.assign(new SpeechSynthesisUtterance(part), { voice, lang: voice.lang, onerror: finished }));
    queue.current[queue.current.length - 1].onend = finished;
    queue.current.forEach((part) => synth()?.speak(part));
    setSpeaking(message);
  }

  /** Safari hanya mau bersuara kalau pernah diminta lewat sentuhan, sedangkan jawabannya baru datang beberapa detik kemudian. */
  function unlock() {
    stop();
    synth()?.speak(Object.assign(new SpeechSynthesisUtterance(" "), { volume: 0 }));
  }

  useEffect(() => () => synth()?.cancel(), []);

  return { ready, speaking, speak, stop, unlock };
}
