"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n/provider";

/**
 * Kamera layar penuh untuk simulasi verifikasi. Gambarnya tidak pernah disalin, dikirim, atau disimpan:
 * "memotret" hanya membekukan pratinjau di layar.
 */
export function Camera({
  facing: initialFacing,
  frame,
  hint,
  onDone,
}: {
  facing: "user" | "environment";
  frame: "card" | "face";
  hint: string;
  onDone: () => void;
}) {
  const t = useT();
  const video = useRef<HTMLVideoElement>(null);
  const [facing, setFacing] = useState(initialFacing);
  const [ready, setReady] = useState(false);
  const [shot, setShot] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let stream: MediaStream | undefined;
    let cancelled = false;

    async function start() {
      try {
        const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing }, audio: false });
        // Komponen sudah ditutup saat izin baru diberikan: matikan lagi kameranya.
        if (cancelled) return media.getTracks().forEach((t) => t.stop());
        stream = media;
        video.current!.srcObject = media;
        setError("");
      } catch {
        if (!cancelled) setError(t("Kamera tidak bisa dibuka. Izinkan akses kamera di browser, atau lewati langkah ini."));
      }
    }
    start();

    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [facing, t]);

  const preview = (className: string) => (
    <video
      ref={video}
      autoPlay
      playsInline
      muted
      onPlaying={() => setReady(true)}
      className={`object-cover ${className} ${facing === "user" ? "-scale-x-100" : ""}`}
    />
  );

  return (
    <div className="flex flex-1 flex-col items-center gap-5">
      {/* Wajah: video memenuhi layar, bagian di luar oval digelapkan. Kartu: video di dalam bingkai. */}
      {frame === "face" ? (
        <>
          {preview("fixed inset-0 z-0 h-dvh w-screen")}
          <div className="pointer-events-none z-[1] aspect-[3/4] w-full max-w-72 rounded-[50%] border-2 border-white/60 shadow-[0_0_0_100vmax_rgba(0,0,0,0.55)]" />
        </>
      ) : (
        <div className="relative aspect-[8/5] w-full overflow-hidden rounded-2xl border-2 border-white/70 bg-black">
          {preview("h-full w-full")}
        </div>
      )}

      {error ? (
        <p role="alert" className="alert alert-error relative z-10">
          {error}
        </p>
      ) : (
        <p className="relative z-10 text-center text-sm text-white/80">{shot ? t("Sudah pas? Kalau belum, ulangi.") : hint}</p>
      )}

      {shot ? (
        <div className="relative z-10 mt-auto flex w-full flex-col gap-3">
          <button type="button" className="btn btn-primary" onClick={onDone}>
            {t("Pakai foto ini")}
          </button>
          <button
            type="button"
            className="btn border-white/60 text-white"
            onClick={() => {
              setShot(false);
              video.current?.play();
            }}
          >
            {t("Ulangi")}
          </button>
        </div>
      ) : (
        <div className="relative z-10 mt-auto flex w-full items-center justify-center gap-6">
          <span className="w-20" />
          <button
            type="button"
            aria-label={t("Ambil foto")}
            disabled={!ready || !!error}
            onClick={() => {
              video.current?.pause();
              setShot(true);
            }}
            className="h-18 w-18 shrink-0 rounded-full border-4 border-white/40 bg-white bg-clip-padding disabled:opacity-40"
          />
          <button
            type="button"
            onClick={() => {
              setReady(false);
              setFacing(facing === "user" ? "environment" : "user");
            }}
            className="w-20 text-xs font-medium text-white"
          >
            {t("Ganti kamera")}
          </button>
        </div>
      )}
    </div>
  );
}
