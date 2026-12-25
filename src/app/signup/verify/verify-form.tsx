"use client";

import { useActionState, useState, useTransition } from "react";
import { TimedAlert } from "@/components/timed-alert";
import { Alert } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { resendSignupCode, verifySignupCode, type VerifyState } from "../../login/actions";
import { useT } from "@/lib/i18n/provider";

const LENGTH = 6;

export function VerifyForm() {
  const t = useT();
  const [state, action, pending] = useActionState<VerifyState, FormData>((previous, data) => attempt(verifySignupCode(previous, data), t), {});
  const [code, setCode] = useState("");
  const [focused, setFocused] = useState(false);
  // False sejak tombol verifikasi ditekan sampai kode diubah lagi; dipakai supaya kotak bergetar sekali saat salah.
  const [edited, setEdited] = useState(true);
  const [resent, setResent] = useState<VerifyState>({});
  const [resending, startResend] = useTransition();

  const wrong = Boolean(state.error) && !edited;
  const full = code.length === LENGTH;

  return (
    <form
      action={(formData) => {
        setEdited(false);
        return action(formData);
      }}
      noValidate
      className="mt-8 flex flex-col gap-5"
    >
      {state.error && <Alert tone="error">{state.error}</Alert>}
      {resent.error && <Alert tone="error">{resent.error}</Alert>}
      {resent.info && (
        <TimedAlert tone="success" onHide={() => setResent({})}>
          {resent.info}
        </TimedAlert>
      )}

      {/* Satu input asli di atas enam kotak tampilan, supaya tempel dan isi otomatis tetap jalan. */}
      <div className="relative">
        <label htmlFor="code" className="sr-only">
          {t("Kode 6 angka")}
        </label>
        <div className={`grid grid-cols-6 gap-2 sm:gap-3 ${wrong ? "pin-shake" : ""}`} aria-hidden="true">
          {Array.from({ length: LENGTH }, (_, i) => {
            const digit = code[i];
            const active = focused && !full && i === code.length;
            return (
              <span
                key={i}
                className={`relative grid h-14 place-items-center rounded-2xl border text-2xl font-semibold tabular-nums transition duration-200 ${
                  wrong
                    ? "border-over bg-over-soft text-over"
                    : active
                      ? "border-accent bg-surface ring-4 ring-accent/15"
                      : digit
                        ? "border-accent/40 bg-accent-soft text-accent dark:text-ink"
                        : "border-(--border) bg-surface"
                }`}
              >
                {digit ? (
                  // key berisi angkanya, jadi animasi muncul ulang tiap angka diganti.
                  <span key={digit} className="digit-pop">
                    {digit}
                  </span>
                ) : (
                  active && <span className="h-6 w-0.5 animate-pulse rounded-full bg-accent" />
                )}
              </span>
            );
          })}
        </div>
        <input
          id="code"
          name="code"
          value={code}
          onChange={(e) => {
            setEdited(true);
            setCode(e.target.value.replace(/\D/g, "").slice(0, LENGTH));
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          // Kotak di bawahnya yang menunjukkan fokus, jadi garis fokus bawaan input transparan ini dimatikan.
          className="bare-input absolute inset-0 h-full w-full cursor-text opacity-0"
        />
      </div>

      <button disabled={!full || pending} className="btn btn-primary mt-1">
        {pending ? t("Memeriksa…") : t("Verifikasi email")}
      </button>

      <p className="text-center text-sm text-muted">
        {t("Belum dapat kode?")}{" "}
        <button
          type="button"
          disabled={resending}
          onClick={() => startResend(async () => setResent(await attempt(resendSignupCode(), t)))}
          className="font-semibold text-accent transition active:opacity-60 disabled:opacity-50"
        >
          {resending ? t("Mengirim…") : t("Kirim ulang")}
        </button>
      </p>
    </form>
  );
}
