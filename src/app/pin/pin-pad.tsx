"use client";

import Link from "@/components/link";
import { useRef, useState, useTransition } from "react";
import { Alert, ChevronIcon } from "@/components/ui";
import { savePin } from "./actions";
import { PIN_LENGTH, PinInput } from "./pin-input";
import { useT } from "@/lib/i18n/provider";

export function PinPad({ changing = false }: { changing?: boolean }) {
  const t = useT();
  const [first, setFirst] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const confirming = first !== "";

  function change(next: string) {
    if (pending) return;
    setError("");
    if (next.length < PIN_LENGTH) return setPin(next);
    if (!confirming) {
      setFirst(next);
      return setPin("");
    }
    if (next !== first) {
      setError(t("PIN tidak sama. Buat lagi dari awal."));
      setFirst("");
      return setPin("");
    }
    setPin(next);
    startTransition(async () => {
      const result = await savePin(next);
      if (result?.error) {
        setError(result.error);
        setFirst("");
        setPin("");
      }
    });
  }

  return (
    <div className="flex flex-1 flex-col md:justify-center">
      <div className="flex items-center justify-between">
        {confirming ? (
          <button
            type="button"
            aria-label={t("Kembali")}
            onClick={() => {
              setFirst("");
              setPin("");
              // Tombol ini mengambil fokus; kembalikan supaya keyboard tetap terbuka.
              inputRef.current?.focus();
            }}
            className="-ml-2 grid h-10 w-10 place-items-center rounded-full"
          >
            <ChevronIcon width={22} height={22} className="rotate-180" />
          </button>
        ) : (
          <span className="h-10" />
        )}
        <Link href={changing ? "/account" : "/welcome"} className="text-sm font-medium text-muted hover:text-ink">
          {changing ? t("Batal") : t("Lewati")}
        </Link>
      </div>
      <div className="mt-2 h-1 rounded-full bg-line">
        <div className="h-full rounded-full bg-accent" style={{ width: confirming ? "100%" : "50%" }} />
      </div>

      <h1 className="mt-6 font-display text-2xl font-semibold">{confirming ? t("Ulangi PIN") : t("Buat PIN")}</h1>
      <p className="mt-1 text-sm text-muted">
        {confirming ? t("Masukkan 4 angka yang sama.") : t("4 angka. Jangan pakai tanggal lahir atau angka berurutan.")}
      </p>

      <div className="mt-10 flex flex-col items-center gap-5">
        <PinInput ref={inputRef} value={pin} onChange={change} />
        {pending && <p className="text-sm text-muted">{t("Menyimpan…")}</p>}
        {error && <Alert tone="error">{error}</Alert>}
      </div>
    </div>
  );
}
