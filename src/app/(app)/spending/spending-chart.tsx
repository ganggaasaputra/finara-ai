"use client";

import { useState } from "react";
import { formatRupiah } from "@/lib/dates";
import { compactRupiah } from "@/lib/finance/summary";
import { INTL_TAG } from "@/lib/i18n/config";
import { useLocale, useT } from "@/lib/i18n/provider";

/** Grafik batang: tumbuh dari bawah saat dibuka, dan ketukan pada batang menonjolkan nominalnya. */
export function SpendingChart({ bars, caption }: { bars: { label: string; total: number }[]; caption: string }) {
  const t = useT();
  const tag = INTL_TAG[useLocale()];
  const [selected, setSelected] = useState<number | null>(null);
  const max = Math.max(...bars.map((b) => Math.abs(b.total)), 1);
  const current = selected === null ? null : bars[selected];

  return (
    <figure className="card p-4">
      <figcaption className="sr-only">{caption}</figcaption>
      <ul className="flex h-44 items-stretch gap-1 border-b-2 border-accent pb-2">
        {bars.map((bar, i) => {
          const active = selected === i;
          return (
            <li key={bar.label} className="flex flex-1 justify-center">
              <button
                type="button"
                aria-pressed={active}
                aria-label={`${bar.label}: ${formatRupiah(bar.total)}`}
                onClick={() => setSelected(active ? null : i)}
                className={`flex h-full w-full flex-col items-center justify-end gap-1 rounded-lg transition-opacity duration-200 active:scale-95 ${
                  selected !== null && !active ? "opacity-40" : ""
                }`}
              >
                <span aria-hidden="true" className={`text-[0.625rem] transition-all duration-200 ${active ? "scale-110 font-bold text-ink" : "text-muted"}`}>
                  {bar.total ? compactRupiah(bar.total, tag) : ""}
                </span>
                <span
                  aria-hidden="true"
                  className={`bar-grow block rounded-t-sm transition-[width] duration-300 ${active ? "w-7" : "w-5"} ${
                    bar.total < 0 ? "bg-over" : i % 2 ? "bg-[#fdd835]" : "bg-accent"
                  }`}
                  style={{ height: `${bar.total ? Math.max(4, (Math.abs(bar.total) / max) * 70) : 0}%`, animationDelay: `${i * 60}ms` }}
                />
                <span aria-hidden="true" className="text-[0.625rem] text-muted">
                  {bar.label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 min-h-5 text-center text-xs text-muted" aria-live="polite">
        {current ? (
          <span key={selected} className="rise inline-block">
            <strong className="text-ink">{current.label}</strong>: {formatRupiah(current.total)}
          </span>
        ) : (
          t("Ketuk batang untuk melihat nominalnya")
        )}
      </p>
    </figure>
  );
}
