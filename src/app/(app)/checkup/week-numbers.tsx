import { CategoryIcon, FitLine } from "@/components/ui";
import { formatRupiah } from "@/lib/dates";
import type { CheckupFacts } from "@/lib/finance/checkup";
import { rangeLabel, weekday } from "@/lib/finance/date-label";
import type { T } from "@/lib/i18n/translate";

const MAX_CATEGORIES = 5;

/** "Naik 20% dari minggu sebelumnya". null bila tidak ada pembandingnya. */
function change(now: number, before: number, t: T): string | null {
  if (before === 0) return null;
  const pct = Math.round(((now - before) / before) * 100);
  if (Math.abs(pct) < 3) return t("Sama dengan minggu sebelumnya");
  return pct > 0 ? t("Naik {pct}% dari minggu sebelumnya", { pct }) : t("Turun {pct}% dari minggu sebelumnya", { pct: -pct });
}

/** Angka tujuh hari yang dinilai: total, batang per hari, dan kategori terbesarnya. */
export function WeekNumbers({ facts, t, tag }: { facts: CheckupFacts; t: T; tag: string }) {
  const max = Math.max(...facts.days.map((d) => d.total), 1);
  const compared = change(facts.expense, facts.previous, t);
  return (
    <>
      <section aria-label={t("Tujuh hari terakhir")} className="rise glass-rim rounded-[32px] bg-hero p-5 text-hero-ink">
        <p className="text-xs text-hero-sub md:text-sm">{t("Pengeluaran {range}", { range: rangeLabel(facts.from, facts.to, tag) })}</p>
        <p className="mt-1 font-display text-3xl font-semibold">
          <FitLine text={formatRupiah(facts.expense)} />
        </p>
        {compared && <p className="text-xs text-hero-sub">{compared}</p>}
        <ul className="mt-4 flex h-24 items-stretch gap-1.5">
          {facts.days.map((d, i) => (
            <li key={d.date} title={`${weekday(d.date, tag)}: ${formatRupiah(d.total)}`} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
              <span className="sr-only">
                {weekday(d.date, tag)}: {formatRupiah(d.total)}
              </span>
              <span aria-hidden="true" className="flex w-full flex-1 items-end justify-center">
                <span
                  className={`bar-grow block w-full max-w-5 rounded-t-sm ${d.total === 0 ? "bg-white/30" : "bg-white"}`}
                  style={{ height: d.total === 0 ? 3 : `${Math.max(6, (d.total / max) * 100)}%`, animationDelay: `${i * 50}ms` }}
                />
              </span>
              <span aria-hidden="true" className="text-[0.625rem] leading-none text-hero-sub">
                {weekday(d.date, tag, "narrow")}
              </span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-white/20 pt-3 text-sm">
          <div>
            <dt className="text-xs text-hero-sub">{t("Pemasukan")}</dt>
            <dd className="mt-0.5 font-semibold tabular-nums">
              <FitLine text={formatRupiah(facts.income)} />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-hero-sub">{t("Transaksi")}</dt>
            <dd className="mt-0.5 font-semibold tabular-nums">{facts.count}</dd>
          </div>
        </dl>
      </section>

      {facts.categories.length > 0 && (
        <section aria-labelledby="terbesar" className="rise card px-4 pt-4" style={{ animationDelay: "70ms" }}>
          <h2 id="terbesar" className="font-display text-base font-semibold">
            {t("Paling banyak keluar")}
          </h2>
          <ul className="mt-1 divide-y divide-line">
            {facts.categories.slice(0, MAX_CATEGORIES).map((c) => {
              const diff = c.total - c.previous;
              return (
                <li key={c.category} className="flex items-center gap-3 py-3">
                  <CategoryIcon name={c.category} emoji={c.emoji} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{t(c.category)}</span>
                    {c.previous > 0 && diff !== 0 && (
                      <span className={`block text-xs ${diff > 0 ? "text-over" : "text-gain"}`}>
                        {diff > 0 ? t("Naik {amount}", { amount: formatRupiah(diff) }) : t("Turun {amount}", { amount: formatRupiah(-diff) })}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 text-sm font-semibold tabular-nums">{formatRupiah(c.total)}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}
