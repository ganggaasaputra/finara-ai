"use client";

import type { Ref } from "react";
import { useT } from "@/lib/i18n/provider";

export const PIN_LENGTH = 4;

type Props = {
  value: string;
  onChange: (digits: string) => void;
  /** "error" menggetarkan kotak, "ok" membuatnya hijau dan melompat berurutan. */
  status?: "idle" | "error" | "ok";
  ref?: Ref<HTMLInputElement>;
};

/**
 * Kolom PIN dengan keyboard perangkat: satu input asli yang transparan di atas empat kotak tampilan.
 * Input tidak pernah dinonaktifkan, karena itu akan menutup keyboard HP. Pemanggil yang mengabaikan ketikan saat sibuk.
 */
export function PinInput({ value, onChange, status = "idle", ref }: Props) {
  const t = useT();
  return (
    <div className="group flex flex-col items-center gap-3 md:items-start">
      <div className="relative">
        <div className={`flex gap-3 ${status === "error" ? "pin-shake" : ""}`} aria-hidden="true">
          {Array.from({ length: PIN_LENGTH }, (_, i) => {
            const filled = i < value.length;
            return (
              <span
                key={i}
                style={status === "ok" ? { animationDelay: `${i * 90}ms` } : undefined}
                className={`grid h-14 w-14 place-items-center rounded-2xl border transition duration-200 lg:h-16 lg:w-16 ${
                  status === "ok"
                    ? "pin-hop border-gain bg-gain-soft text-gain"
                    : status === "error"
                      ? "border-over bg-over-soft text-over"
                      : filled
                        ? "border-accent/40 bg-accent-soft text-accent"
                        : i === value.length
                          ? "border-(--border) bg-surface group-focus-within:border-accent group-focus-within:ring-4 group-focus-within:ring-accent/15"
                          : "border-(--border) bg-surface"
                }`}
              >
                {filled || status === "ok" ? (
                  <span className="h-3.5 w-3.5 rounded-full bg-current" />
                ) : (
                  i === value.length && <span className="hidden h-6 w-0.5 animate-pulse rounded-full bg-accent group-focus-within:block" />
                )}
              </span>
            );
          })}
        </div>
        <input
          ref={ref}
          // Bukan type="password": pengelola sandi bisa mengisinya dengan password akun. Angkanya tetap tidak terlihat.
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          autoFocus
          aria-label={t("PIN 4 angka")}
          aria-invalid={status === "error"}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, PIN_LENGTH))}
          // Kursor selalu di akhir, supaya angka tidak tersisip di tengah saat kotak diketuk.
          onSelect={(e) => {
            const input = e.currentTarget;
            const end = input.value.length;
            if (input.selectionStart !== end) input.setSelectionRange(end, end);
          }}
          className="bare-input absolute inset-0 h-full w-full cursor-text opacity-0"
        />
      </div>
      {/* Sebagian HP baru memunculkan keyboard setelah kolomnya diketuk. */}
      <p className="text-xs text-muted group-focus-within:invisible">{t("Ketuk kotak untuk mengetik PIN")}</p>
    </div>
  );
}
