"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Spinner } from "@/components/form";
import { CloseIcon, SendIcon } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";
import type { T } from "@/lib/i18n/translate";
import { startRecording, type Recording } from "./recording";

const MAX_SECONDS = 60;
const TICK_MS = 100;
/** Cukup untuk memenuhi panel terlebar. Di layar sempit, yang lama terpotong di kiri. */
const BARS = 160;

function microphoneError(e: unknown, t: T) {
  const name = e instanceof DOMException ? e.name : "";
  if (name === "NotAllowedError") return t("Mikrofon belum diizinkan. Izinkan mikrofon untuk situs ini di pengaturan browser, lalu coba lagi.");
  if (name === "NotFoundError") return t("Mikrofon tidak ditemukan.");
  return t("Mikrofon tidak bisa dipakai. Tutup aplikasi lain yang sedang memakainya, lalu coba lagi.");
}

/** Pengganti kolom ketik selama merekam. Langsung merekam begitu dipasang, dan mikrofonnya mati begitu dilepas. */
export function VoiceBar({ onText, onClose }: { onText: (text: string) => void; onClose: (error?: string) => void }) {
  const t = useT();
  const [step, setStep] = useState<"asking" | "recording" | "reading">("asking");
  const [levels, setLevels] = useState<number[]>([]);
  const recording = useRef<Recording | null>(null);
  const request = useRef<AbortController | null>(null);
  const sendRef = useRef<HTMLButtonElement>(null);
  const seconds = Math.floor((levels.length * TICK_MS) / 1000);

  const failed = useEffectEvent((e: unknown) => onClose(microphoneError(e, t)));

  useEffect(() => {
    let closed = false;
    startRecording().then(
      (started) => {
        // Sudah dibatalkan saat izinnya baru diberikan: matikan lagi mikrofonnya.
        if (closed) return started.cancel();
        recording.current = started;
        setStep("recording");
      },
      (e: unknown) => {
        if (!closed) failed(e);
      },
    );
    return () => {
      closed = true;
      recording.current?.cancel();
      request.current?.abort();
    };
  }, []);

  async function send() {
    const active = recording.current;
    if (!active) return;
    recording.current = null;
    setStep("reading");
    const controller = (request.current = new AbortController());
    let error: string | undefined;
    try {
      const voice = await active.stop();
      if (controller.signal.aborted) return;
      if (!voice) return onClose(t("Suaramu tidak terdengar jelas. Coba bicara lebih dekat ke mikrofon."));
      const form = new FormData();
      form.append("voice", voice, "voice.wav");
      const res = await fetch("/api/chat/voice", { method: "POST", body: form, signal: controller.signal });
      // Sesi berakhir atau terkunci PIN: muat ulang mengarahkan ke halaman masuk atau layar kunci.
      if (res.status === 401) return window.location.reload();
      const data = (await res.json()) as { text?: string; error?: string };
      if (data.text) return onText(data.text);
      error = data.error;
    } catch (e) {
      if (controller.signal.aborted) return;
      if (e instanceof TypeError) error = t("Tidak bisa terhubung ke server. Periksa koneksi lalu kirim ulang.");
    }
    onClose(error ?? t("Rekaman suara gagal diproses. Coba lagi."));
  }

  const tick = useEffectEvent(() => {
    const active = recording.current;
    if (!active) return;
    if (levels.length * TICK_MS >= MAX_SECONDS * 1000) return void send();
    setLevels((all) => [...all, active.level()]);
  });
  useEffect(() => {
    if (step !== "recording") return;
    sendRef.current?.focus();
    const timer = setInterval(tick, TICK_MS);
    return () => clearInterval(timer);
  }, [step]);

  return (
    <div
      role="group"
      aria-label={t("Pesan suara")}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
      className="flex items-center gap-2 rounded-full border border-accent glass-bar p-1.5"
    >
      <button type="button" autoFocus onClick={() => onClose()} aria-label={t("Batal")} title={t("Batal")} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted hover:bg-accent-soft hover:text-accent">
        <CloseIcon width={18} height={18} />
      </button>
      {step === "reading" ? (
        <p role="status" className="flex min-w-0 flex-1 items-center gap-2 text-sm text-muted">
          <Spinner />
          {t("Mengubah suara jadi teks…")}
        </p>
      ) : (
        <>
          <span role="status" className="sr-only">
            {step === "recording" ? t("Sedang merekam") : t("Menyalakan mikrofon")}
          </span>
          {/* Tinggi tiap batang mengikuti kerasnya suara di mikrofon. Yang terbaru di kanan. */}
          <span aria-hidden="true" className="flex h-8 min-w-0 flex-1 items-center justify-end gap-[3px] overflow-hidden">
            {Array.from({ length: BARS }, (_, i) => levels[levels.length - BARS + i] ?? 0).map((level, i) => (
              <span key={i} style={{ height: `${Math.max(3, level * 32)}px` }} className={`w-[3px] shrink-0 rounded-full ${level > 0 ? "bg-accent" : "bg-muted/40"}`} />
            ))}
          </span>
          <span role="timer" className="shrink-0 px-1 text-sm font-medium tabular-nums">
            {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
          </span>
        </>
      )}
      <button
        ref={sendRef}
        type="button"
        onClick={send}
        disabled={step !== "recording"}
        aria-label={t("Kirim suara")}
        title={t("Kirim suara")}
        className="btn btn-primary h-10 w-10 shrink-0"
        style={{ padding: 0, minHeight: 40 }}
      >
        <SendIcon width={20} height={20} />
      </button>
    </div>
  );
}
