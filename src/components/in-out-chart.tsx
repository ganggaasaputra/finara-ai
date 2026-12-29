"use client";

import { useState } from "react";
import { FitLine } from "@/components/ui";
import { formatRupiah } from "@/lib/dates";
import { monthLabel, shortMonth } from "@/lib/finance/pace";
import { INTL_TAG } from "@/lib/i18n/config";
import { useLocale, useT } from "@/lib/i18n/provider";

type Month = { month: string; income: number; expense: number };

const IN = "bg-[#388e3d] dark:bg-[#43a047]";
const OUT = "bg-[#304ffe] dark:bg-[#5b74ff]";

/** Uang masuk dan keluar tiap bulan, berdampingan. Angka bulan yang dipilih ada di bawahnya; awalnya bulan terakhir. */
export function InOutChart({ months, className = "" }: { months: Month[]; className?: string }) {
  const t = useT();
  const tag = INTL_TAG[useLocale()];
  const [selected, setSelected] = useState(months.length - 1);
  const max = Math.max(...months.flatMap((m) => [m.income, m.expense]), 1);
  const current = months[selected];
  const height = (n: number) => (n ? `${Math.max(3, (n / max) * 100)}%` : "2px");

  return (
    <figure className={className}>
      <figcaption className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <span className="font-display text-base font-semibold">{t("Masuk dan keluar")}</span>
        <span className="flex gap-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-xs ${IN}`} />
            {t("Pemasukan")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-xs ${OUT}`} />
            {t("Pengeluaran")}
          </span>
        </span>
      </figcaption>
      <ul className="mt-4 flex h-36 items-stretch gap-1 md:h-44">
        {months.map((m, i) => (
          <li key={m.month} className="flex min-w-0 flex-1">
            <button
              type="button"
              aria-pressed={i === selected}
              aria-label={t("{month}: masuk {income}, keluar {expense}", { month: monthLabel(m.month, tag), income: formatRupiah(m.income), expense: formatRupiah(m.expense) })}
              onClick={() => setSelected(i)}
              onPointerEnter={(e) => e.pointerType === "mouse" && setSelected(i)}
              className={`flex min-w-0 flex-1 flex-col items-center gap-2 rounded-xl pt-2 transition-colors ${i === selected ? "bg-accent-soft" : ""}`}
            >
              <span aria-hidden="true" className="flex w-full flex-1 items-end justify-center gap-0.5 border-b border-line">
                <span className={`bar-grow w-2.5 rounded-t-sm md:w-4 ${IN}`} style={{ height: height(m.income), animationDelay: `${i * 50}ms` }} />
                <span className={`bar-grow w-2.5 rounded-t-sm md:w-4 ${OUT}`} style={{ height: height(m.expense), animationDelay: `${i * 50 + 25}ms` }} />
              </span>
              <span aria-hidden="true" className={`pb-1.5 text-[0.6875rem] leading-none ${i === selected ? "font-semibold text-ink" : "text-muted"}`}>
                {shortMonth(m.month, tag)}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <dl aria-live="polite" className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3 text-xs">
        {[
          { label: t("Pemasukan"), value: current.income },
          { label: t("Pengeluaran"), value: current.expense },
          { label: t("Sisa"), value: current.income - current.expense },
        ].map((row) => (
          <div key={row.label} className="min-w-0">
            <dt className="text-muted">{row.label}</dt>
            <dd className="mt-0.5 text-[0.8125rem] font-semibold tabular-nums">
              <FitLine text={formatRupiah(row.value)} />
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}
