"use client";

import { useOptimistic, useState, useTransition } from "react";
import { attempt } from "@/lib/attempt";
import { setLocale } from "@/lib/i18n/actions";
import { LOCALES, type Locale } from "@/lib/i18n/config";
import { useLocale, useT } from "@/lib/i18n/provider";

const SHORT: Record<Locale, string> = { id: "ID", en: "EN" };
// Nama bahasa selalu ditulis dalam bahasanya sendiri, supaya bisa dikenali dari bahasa mana pun.
const NAME: Record<Locale, string> = { id: "Bahasa Indonesia", en: "English" };

/** Dua pilihan bahasa dengan penanda yang bergeser. Berganti bahasa langsung, lalu halaman dimuat ulang oleh server. */
export function LanguageToggle() {
  const t = useT();
  const locale = useLocale();
  const [shown, setShown] = useOptimistic(locale);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function pick(next: Locale) {
    if (next === shown) return;
    setError("");
    startTransition(async () => {
      setShown(next);
      // Bila gagal, penandanya kembali sendiri ke bahasa semula.
      const failed = await attempt(setLocale(next), t);
      if (failed) setError(failed.error);
    });
  }

  return (
    <div role="radiogroup" aria-label={t("Bahasa")} aria-busy={pending} className="relative grid grid-cols-2 rounded-full bg-paper p-0.5 text-xs font-bold">
      <span
        aria-hidden="true"
        className="absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full glass-accent transition-transform duration-400 ease-(--glide)"
        style={{ transform: `translateX(${LOCALES.indexOf(shown) * 100}%)` }}
      />
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={l === shown}
          aria-label={NAME[l]}
          lang={l}
          onClick={() => pick(l)}
          className={`relative z-10 px-3 py-2 transition-colors duration-300 ${
            l === shown ? "text-accent-ink" : "text-muted hover:text-ink"
          }`}
        >
          {SHORT[l]}
        </button>
      ))}
      {error && (
        <p role="alert" className="rise absolute right-0 top-full mt-1 w-max text-xs font-normal text-over">
          {error}
        </p>
      )}
    </div>
  );
}
