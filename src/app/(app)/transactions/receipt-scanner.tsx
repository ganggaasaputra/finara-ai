"use client";

import Link from "@/components/link";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { CheckIcon, WarnIcon } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";
import type { ScanResult } from "./receipt-actions";
import { shrink, toJpeg } from "./shrink-image";

type Step = { name: "camera" } | { name: "reading"; image: string } | { name: "result"; image: string; result: ScanResult };

const OPEN_MS = 420;
const CLOSE_MS = 240;
const CORNERS = [
  "left-0 top-0 rounded-tl-3xl border-l-4 border-t-4",
  "right-0 top-0 rounded-tr-3xl border-r-4 border-t-4",
  "bottom-0 left-0 rounded-bl-3xl border-b-4 border-l-4",
  "bottom-0 right-0 rounded-br-3xl border-b-4 border-r-4",
];
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const ScanIcon = () => (
  <svg viewBox="0 0 320 320" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M62 108V79Q62 57 84 57H116M204 57H236Q258 57 258 79V108M258 212V238Q258 260 236 260H204M116 260H84Q62 260 62 238V212" />
    <path d="M100 130V122Q100 101 122 101H198Q220 101 220 122V130" />
    <path d="M80 156H240M100 156L104 196Q106 216 128 216H192Q214 216 216 196L220 156" />
  </svg>
);

const CloseX = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

const Gallery = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
    <circle cx="9" cy="9.75" r="1.6" />
    <path d="M4 17l4.6-4.2a1.5 1.5 0 012 0L15 17m-1.8-1.7l2-1.9a1.5 1.5 0 012 0l3 2.8" />
  </svg>
);

/**
 * Tombol scan yang langsung membuka kamera di atas halaman yang sedang dibuka. Layar kamera membesar dari tombolnya,
 * lalu foto dibaca AI dan hasilnya tampil di layar yang sama. Kalau kamera ditolak atau tidak ada, pengguna masih bisa
 * memakai kamera bawaan HP atau memilih foto.
 */
export function ReceiptScanner({
  icon,
  label,
  className,
  scan,
}: {
  icon: ReactNode;
  /** Tulisan di samping atau di bawah ikon. Tanpa ini tombolnya hanya ikon. */
  label?: string;
  className: string;
  scan: (formData: FormData) => Promise<ScanResult>;
}) {
  const t = useT();
  const origin = useRef<HTMLSpanElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>({ name: "camera" });
  const [ready, setReady] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [taps, setTaps] = useState(0);
  const [, start] = useTransition();
  const live = open && step.name === "camera";
  const image = step.name === "camera" ? "" : step.image;

  // Kamera hanya menyala selama layar bidik terlihat.
  useEffect(() => {
    if (!live) return;
    let stream: MediaStream | undefined;
    let cancelled = false;
    async function begin() {
      try {
        const media = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        // Layar sudah ditutup saat izin baru diberikan: matikan lagi kameranya.
        if (cancelled) return media.getTracks().forEach((track) => track.stop());
        stream = media;
        video.current!.srcObject = media;
      } catch {
        if (!cancelled) setBlocked(true);
      }
    }
    begin();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [live]);

  useEffect(() => {
    if (image) return () => URL.revokeObjectURL(image);
  }, [image]);

  /** Lingkaran yang membesar dari tombol sampai memenuhi layar, atau sebaliknya. */
  function bloom(direction: "normal" | "reverse") {
    const box = origin.current?.getBoundingClientRect();
    if (!box || calm()) return;
    const at = `${box.x + box.width / 2}px ${box.y + box.height / 2}px`;
    dialog.current?.animate([{ clipPath: `circle(${Math.max(box.height / 2, 28)}px at ${at})` }, { clipPath: `circle(150% at ${at})` }], {
      duration: direction === "normal" ? OPEN_MS : CLOSE_MS,
      easing: "cubic-bezier(0.3, 0.7, 0.2, 1)",
      direction,
      fill: direction === "reverse" ? "forwards" : "none",
    });
  }

  function restart() {
    setReady(false);
    setBlocked(false);
    setStep({ name: "camera" });
  }

  function show() {
    navigator.vibrate?.(12);
    setTaps((n) => n + 1);
    if (step.name === "camera") restart();
    setOpen(true);
    dialog.current?.showModal();
    bloom("normal");
  }

  function hide() {
    bloom("reverse");
    // Bukan menunggu animasinya, supaya tetap tertutup walau animasi dimatikan.
    setTimeout(() => dialog.current?.close(), calm() ? 0 : CLOSE_MS - 20);
  }

  function onClosed() {
    // Tombolnya sudah ditekan lagi sebelum kabar penutupan ini sampai: biarkan layarnya terbuka.
    if (dialog.current?.open) return;
    dialog.current?.getAnimations().forEach((a) => a.cancel());
    setOpen(false);
    // Foto yang masih dibaca tetap diproses; hasilnya terlihat saat tombol ditekan lagi.
    if (step.name === "result") restart();
  }

  function read(photo: Blob) {
    setStep({ name: "reading", image: URL.createObjectURL(photo) });
    start(async () => {
      let result: ScanResult;
      try {
        const data = new FormData();
        data.append("receipt", new File([photo], "struk.jpg", { type: "image/jpeg" }));
        result = await scan(data);
      } catch {
        result = { ok: false, message: t("Foto gagal dikirim. Periksa koneksimu, lalu coba lagi.") };
      }
      navigator.vibrate?.(result.ok ? 30 : [40, 60, 40]);
      setStep((now) => (now.name === "reading" ? { name: "result", image: now.image, result } : now));
    });
  }

  function unreadable() {
    setStep({ name: "result", image: "", result: { ok: false, message: t("Foto tidak bisa dibaca. Coba ambil ulang dengan cahaya yang cukup.") } });
  }

  async function shoot() {
    const v = video.current;
    // Sudah dijeda berarti fotonya sedang diambil: ketukan ganda tidak boleh mencatat struk dua kali.
    if (!v?.videoWidth || v.paused) return;
    navigator.vibrate?.(20);
    v.pause();
    try {
      read(await toJpeg(v, v.videoWidth, v.videoHeight));
    } catch {
      unreadable();
    }
  }

  async function pick(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    try {
      read(await shrink(file));
    } catch {
      unreadable();
    }
  }

  const busy = step.name === "reading";
  const result = step.name === "result" ? step.result : null;
  // Riak mengikuti bentuk tombolnya, atau hanya ikonnya bila ada tulisan. Kunci berganti tiap ketukan, supaya selalu diputar dari awal.
  const ripple = taps > 0 && <span key={taps} aria-hidden="true" className="scan-ripple absolute inset-0 rounded-[inherit] bg-accent opacity-0" />;

  return (
    <>
      <button
        type="button"
        onClick={show}
        aria-haspopup="dialog"
        aria-label={busy ? t("Membaca struk…") : t("Scan struk")}
        className={`relative cursor-pointer transition duration-150 active:scale-90 ${className}`}
      >
        {!label && ripple}
        <span ref={origin} className={`relative grid shrink-0 place-items-center rounded-full ${busy ? "scan-busy" : ""}`}>
          {label && ripple}
          <span className="relative">{icon}</span>
          {!open && result && <span aria-hidden="true" className={`absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white ${result.ok ? "bg-gain" : "bg-over"}`} />}
        </span>
        {label}
      </button>

      <dialog
        ref={dialog}
        aria-label={t("Scan struk")}
        onClose={onClosed}
        onCancel={(e) => {
          // Pemilih foto yang dibatalkan juga mengirim "cancel"; itu bukan perintah menutup layar.
          if (e.target !== dialog.current) return;
          e.preventDefault();
          hide();
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-[#0b0d17] p-0 text-white backdrop:bg-transparent"
      >
        {open && (
          <div className="relative flex h-full flex-col items-center px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
            {step.name === "camera" && (
              <video
                ref={video}
                autoPlay
                playsInline
                muted
                onPlaying={() => setReady(true)}
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0"}`}
              />
            )}
            {image && (
              // Foto sementara di memori browser, bukan berkas yang bisa dioptimasi.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt="" className={`absolute inset-0 h-full w-full object-cover transition duration-500 ${result ? "scale-105 opacity-30 blur-md" : ""}`} />
            )}
            {busy && <span aria-hidden="true" className="scan-flash pointer-events-none absolute inset-0 z-20 bg-white opacity-0" />}

            <header className="relative z-10 grid w-full grid-cols-[2.75rem_1fr_2.75rem] items-center">
              <button type="button" onClick={hide} aria-label={t("Tutup")} className="grid h-11 w-11 place-items-center rounded-full bg-black/40 transition active:scale-90">
                <CloseX />
              </button>
              <p className="text-center font-display text-base font-semibold">{t("Scan struk")}</p>
            </header>

            {result ? (
              <div className="relative z-10 m-auto flex w-full max-w-sm flex-col items-center gap-5 text-center">
                <span aria-hidden="true" className={`scan-pop grid h-20 w-20 place-items-center rounded-full ${result.ok ? "bg-[#1f9d55]" : "bg-[#d32f2f]"}`}>
                  {result.ok ? <CheckIcon width={38} height={38} /> : <WarnIcon width={34} height={34} />}
                </span>
                <p role="status" className="rise text-base font-medium">
                  {result.message}
                </p>
                <div className="rise mt-2 flex w-full flex-col gap-3">
                  <button type="button" className="btn btn-primary" onClick={result.ok ? hide : restart}>
                    {result.ok ? t("Selesai") : t("Coba lagi")}
                  </button>
                  <button type="button" className="btn border-white/60! text-white" onClick={result.ok ? restart : hide}>
                    {result.ok ? t("Scan struk lain") : t("Tutup")}
                  </button>
                  {result.ok && (
                    <Link href="/transactions#riwayat" onClick={hide} className="py-2 text-sm font-medium text-white/80 underline underline-offset-4">
                      {t("Lihat di riwayat")}
                    </Link>
                  )}
                </div>
              </div>
            ) : blocked && !busy ? (
              <div className="relative z-10 m-auto flex w-full max-w-sm flex-col items-center gap-4 text-center">
                <p role="alert" className="text-base font-medium">
                  {t("Kamera tidak bisa dibuka. Izinkan akses kamera di pengaturan browser, atau pakai salah satu cara ini.")}
                </p>
                <label className="btn btn-primary w-full cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-white">
                  {t("Buka kamera HP")}
                  <input type="file" accept="image/*" capture="environment" onChange={(e) => pick(e.target)} className="sr-only" />
                </label>
                <label className="btn w-full cursor-pointer border-white/60! text-white focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-white">
                  {t("Pilih dari galeri")}
                  <input type="file" accept="image/*" onChange={(e) => pick(e.target)} className="sr-only" />
                </label>
              </div>
            ) : (
              <>
                {/* Bingkai struk: bagian luarnya digelapkan, garis pemindai bergerak naik turun. */}
                <div className="scan-frame relative my-5 aspect-[3/5] min-h-0 max-w-full flex-1 rounded-3xl shadow-[0_0_0_100vmax_rgba(5,7,18,0.55)]">
                  {CORNERS.map((corner) => (
                    <span key={corner} aria-hidden="true" className={`absolute h-10 w-10 border-white ${corner}`} />
                  ))}
                  <span aria-hidden="true" className="absolute inset-3 overflow-hidden rounded-2xl">
                    <span className={`scan-line absolute inset-0 ${busy ? "scan-line-fast" : ""}`}>
                      <span className="absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-[#7b8cff]/50 to-transparent" />
                      <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#aeb9ff] shadow-[0_0_14px_3px_#5b70ff]" />
                    </span>
                  </span>
                </div>

                <div aria-live="polite" className="relative z-10 text-center">
                  <p className="font-medium">{busy ? t("Membaca struk…") : ready ? t("Paskan seluruh struk di dalam bingkai") : t("Membuka kamera…")}</p>
                  <p className="mt-1 text-xs text-white/70 md:hidden">{t("Foto dikirim ke Google Gemini untuk dibaca dan tidak disimpan di aplikasi ini.")}</p>
                </div>

                <div className={`relative z-10 mt-5 grid w-full max-w-xs grid-cols-3 items-center justify-items-center transition-opacity duration-200 ${busy ? "pointer-events-none opacity-0" : ""}`}>
                  <label title={t("Pilih dari galeri")} className="grid h-12 w-12 cursor-pointer place-items-center rounded-full bg-white/15 transition focus-within:outline-2 focus-within:outline-white active:scale-90">
                    <Gallery />
                    <input type="file" accept="image/*" disabled={busy} aria-label={t("Pilih dari galeri")} onChange={(e) => pick(e.target)} className="sr-only" />
                  </label>
                  <button
                    type="button"
                    aria-label={t("Ambil foto")}
                    disabled={!ready || busy}
                    onClick={shoot}
                    className="h-18 w-18 rounded-full border-4 border-white/40 bg-white bg-clip-padding transition active:scale-90 disabled:opacity-40"
                  />
                </div>
              </>
            )}

            {/* Warna tombolnya memenuhi layar dulu, lalu memudar menjadi kamera. */}
            <span aria-hidden="true" className="scan-bloom pointer-events-none absolute inset-0 z-30 grid place-items-center bg-accent text-accent-ink opacity-0">
              <span className="scale-[2.4]">
                <ScanIcon />
              </span>
            </span>
          </div>
        )}
      </dialog>
    </>
  );
}
