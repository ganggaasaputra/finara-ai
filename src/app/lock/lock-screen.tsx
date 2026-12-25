"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Alert } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { PIN_LENGTH, PinInput } from "../pin/pin-input";
import { forgotPin, unlock } from "./actions";
import { useT } from "@/lib/i18n/provider";

/** Gembok: badan terisi dengan lubang kunci. Saat PIN benar, pengaitnya terangkat dan warnanya hijau. */
function Padlock({ open }: { open: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid h-[4.5rem] w-[4.5rem] place-items-center rounded-full transition-colors duration-300 ${
        open ? "lock-open lock-pop bg-gain-soft text-gain" : "bg-accent-soft text-accent"
      }`}
    >
      <svg viewBox="0 0 32 32" width="38" height="38">
        <path
          className="lock-shackle"
          d="M10.500 14V10.500a5.500 5.500 0 0 1 11 0V14"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <rect x="6" y="13.500" width="20" height="14" rx="4.500" fill="currentColor" />
        <circle cx="16" cy="19.500" r="2.200" fill="var(--surface-solid)" />
        <path d="M16 21v3" stroke="var(--surface-solid)" strokeWidth="2.200" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function LockScreen({ name }: { name: string }) {
  const t = useT();
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState<"idle" | "error" | "ok">("idle");
  const [confirmForgot, setConfirmForgot] = useState(false);
  const [pending, startTransition] = useTransition();

  // Getaran kotak berhenti sendiri; setelah PIN benar, animasi diputar sebentar sebelum pindah.
  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => (status === "ok" ? router.replace("/dashboard") : setStatus("idle")), status === "ok" ? 1100 : 450);
    return () => clearTimeout(timer);
  }, [status, router]);

  function change(next: string) {
    if (pending || status === "ok") return;
    setError("");
    setStatus("idle");
    setPin(next);
    if (next.length < PIN_LENGTH) return;
    startTransition(async () => {
      const result = await attempt(unlock(next), t);
      if (result.error) {
        setError(result.error);
        setPin("");
        setStatus("error");
      } else if (result.ok) {
        setStatus("ok");
      }
    });
  }

  return (
    <div className="flex flex-1 flex-col md:justify-center">
      <div className="mt-6 flex flex-col items-center text-center">
        <Padlock open={status === "ok"} />
        <h1 className="mt-4 font-display text-2xl font-semibold">{status === "ok" ? t("PIN benar") : t("Masukkan PIN")}</h1>
        <p className="mt-1 text-sm text-muted">{status === "ok" ? t("Membuka aplikasi…") : t("Halo, {name}.", { name })}</p>
      </div>

      <div className="mt-8 flex flex-col items-center gap-5">
        <PinInput value={pin} onChange={change} status={status} />
        {pending && <p className="text-sm text-muted">{t("Memeriksa…")}</p>}
        {error && <Alert tone="error">{error}</Alert>}
      </div>

      <form action={forgotPin} className="mt-4 text-center">
        {confirmForgot ? (
          <>
            <p className="text-sm text-muted">{t("Kamu akan keluar. Setelah masuk lagi, PIN lama dihapus.")}</p>
            <div className="mt-2 flex justify-center gap-4 text-sm font-medium">
              <button className="text-accent">{t("Keluar dan reset")}</button>
              <button type="button" onClick={() => setConfirmForgot(false)} className="text-muted">
                {t("Batal")}
              </button>
            </div>
          </>
        ) : (
          <button type="button" onClick={() => setConfirmForgot(true)} className="text-sm font-medium text-accent">
            {t("Lupa PIN?")}
          </button>
        )}
      </form>
    </div>
  );
}
