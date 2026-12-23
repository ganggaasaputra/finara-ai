"use client";

import Link from "@/components/link";
import { useEffect, useState } from "react";
import { CameraIcon, CheckIcon, ChevronIcon } from "@/components/ui";
import { ScanArt, SelfieArt, SetupArt } from "./art";
import { Camera } from "./camera";
import { useT } from "@/lib/i18n/provider";
import { tr } from "@/lib/i18n/translate";

type Step = "scan-intro" | "scan" | "scan-progress" | "selfie-intro" | "selfie" | "setup";

const ORDER: Step[] = ["scan-intro", "scan", "scan-progress", "selfie-intro", "selfie", "setup"];
const CHECKS = [tr("Email terverifikasi"), tr("Memeriksa dokumen"), tr("Memeriksa foto")];

export function VerificationFlow() {
  const t = useT();
  const [step, setStep] = useState<Step>("scan-intro");
  const [done, setDone] = useState(0);
  const index = ORDER.indexOf(step);
  const dark = step === "scan" || step === "selfie" || step === "scan-progress";

  // Jeda tiruan untuk layar proses.
  useEffect(() => {
    if (step === "scan-progress") {
      const t = setTimeout(() => setStep("selfie-intro"), 2200);
      return () => clearTimeout(t);
    }
    if (step === "setup" && done < CHECKS.length) {
      const t = setTimeout(() => setDone((d) => d + 1), 900);
      return () => clearTimeout(t);
    }
  }, [step, done]);

  // Layar proses tidak bisa didatangi ulang, jadi "kembali" melompatinya.
  const back = () => setStep(step === "selfie-intro" ? "scan-intro" : ORDER[index - 1]);

  return (
    <div className={`flex min-h-dvh flex-1 flex-col ${dark ? "bg-[#121212] text-white" : ""}`}>
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col px-6 py-6">
        <div className="relative z-10 flex items-center justify-between">
          {index > 0 && step !== "setup" ? (
            <button type="button" onClick={back} aria-label={t("Kembali")} className="-ml-2 grid h-10 w-10 place-items-center rounded-full">
              <ChevronIcon width={22} height={22} className="rotate-180" />
            </button>
          ) : (
            <span className="h-10" />
          )}
          <Link href="/dashboard" className="text-sm font-medium opacity-70 hover:opacity-100">
            {t("Lewati")}
          </Link>
        </div>
        {!dark && (
          <div className="mt-2 h-1 rounded-full bg-line" aria-hidden="true">
            <div className="h-full rounded-full bg-accent" style={{ width: `${((index + 1) / ORDER.length) * 100}%` }} />
          </div>
        )}
        <p className={`relative z-10 mt-2 rounded-lg px-3 py-1.5 text-center text-xs ${dark ? "bg-black/60" : "bg-accent-soft text-accent"}`}>
          {t("Simulasi. Foto tidak dikirim atau disimpan, dan identitasmu tidak benar-benar diperiksa.")}
        </p>

        {(step === "scan-intro" || step === "selfie-intro") && (
          <div className="flex flex-1 flex-col items-center text-center">
            <div className="mt-8">{step === "scan-intro" ? <ScanArt /> : <SelfieArt />}</div>
            <h1 className="mt-6 text-balance font-display text-2xl font-semibold">
              {step === "scan-intro" ? t("Scan kartu identitas") : t("Ambil selfie")}
            </h1>
            <p className="mt-2 text-sm text-muted">
              {step === "scan-intro"
                ? t("Arahkan kamera ke sisi depan kartu. Untuk mencoba, kartu apa pun bisa dipakai.")
                : t("Pastikan seluruh wajahmu terlihat di dalam bingkai.")}
            </p>
            <button
              type="button"
              onClick={() => setStep(step === "scan-intro" ? "scan" : "selfie")}
              className="mt-auto flex flex-col items-center gap-2 text-sm font-medium"
            >
              <span className="grid h-14 w-14 place-items-center rounded-full bg-accent text-accent-ink">
                <CameraIcon width={24} height={24} />
              </span>
              {step === "scan-intro" ? t("Scan") : t("Ambil selfie")}
            </button>
          </div>
        )}

        {step === "scan" && (
          <div className="mt-4 flex flex-1 flex-col">
            <h1 className="mb-6 text-center font-display text-lg font-medium">{t("Posisikan sisi depan kartu di bingkai")}</h1>
            <Camera key="card" facing="environment" frame="card" hint={t("Pegang stabil dan hindari pantulan cahaya.")} onDone={() => setStep("scan-progress")} />
          </div>
        )}

        {step === "selfie" && (
          <div className="mt-4 flex flex-1 flex-col">
            <h1 className="sr-only">{t("Ambil selfie")}</h1>
            <Camera key="face" facing="user" frame="face" hint={t("Pegang ponsel sejauh lengan.")} onDone={() => setStep("setup")} />
          </div>
        )}

        {step === "scan-progress" && (
          <div className="flex flex-1 flex-col items-center justify-center text-center" role="status">
            {/* Gambar kartu contoh, bukan foto pengguna. */}
            <div aria-hidden="true" className="relative aspect-[8/5] w-56 overflow-hidden rounded-xl bg-white">
              <div className="h-7 bg-accent" />
              <div className="flex gap-3 p-3">
                <span className="h-16 w-14 rounded-md bg-[#c9ccff]" />
                <span className="flex flex-1 flex-col gap-2 pt-1">
                  <span className="h-2 w-full rounded-full bg-[#2a2a2a]" />
                  <span className="h-2 w-4/5 rounded-full bg-[#d0d0d0]" />
                  <span className="h-2 w-3/5 rounded-full bg-[#d0d0d0]" />
                </span>
              </div>
              <span className="scan-sweep absolute inset-y-0 w-3 bg-accent/50" />
            </div>
            <h1 className="mt-12 font-display text-2xl font-semibold">{t("Memproses kartu")}</h1>
            <p className="mt-2 text-sm text-white/70">{t("Tunggu sebentar, tidak lama kok.")}</p>
            <div className="mt-8 h-1.5 w-48 overflow-hidden rounded-full bg-white/80">
              <div className="scan-fill h-full w-1/2 rounded-full bg-accent" />
            </div>
          </div>
        )}

        {step === "setup" && (
          <div className="flex flex-1 flex-col items-center text-center">
            <div className="mt-8">
              <SetupArt />
            </div>
            <h1 className="mt-6 font-display text-2xl font-semibold">
              {done === CHECKS.length ? t("Simulasi selesai") : t("Menyiapkan akun")}
            </h1>
            <ul className="mt-6 w-full text-left text-sm" aria-live="polite">
              {CHECKS.map((text, i) => (
                <li key={text} className="flex items-center gap-3 border-b border-line py-3">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-accent-soft text-xs text-accent">{i + 1}</span>
                  {t(text)}
                  {i < done ? (
                    <span className="ml-auto grid h-5 w-5 place-items-center rounded-full bg-accent text-accent-ink">
                      <CheckIcon width={12} height={12} strokeWidth={3} />
                      <span className="sr-only">{t("selesai")}</span>
                    </span>
                  ) : (
                    i === done && <span className="ml-auto h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent" />
                  )}
                </li>
              ))}
            </ul>
            {done === CHECKS.length && (
              <Link href="/pin" className="btn btn-primary mt-auto w-full">
                {t("Lanjut buat PIN")}
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
