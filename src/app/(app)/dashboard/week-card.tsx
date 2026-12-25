import Link from "@/components/link";
import { FitLine } from "@/components/ui";
import { formatRupiah } from "@/lib/dates";
import type { DayTotal } from "@/lib/finance/queries";
import type { T } from "@/lib/i18n/translate";

/** Pengeluaran hari ini, dengan batang 7 hari terakhir sebagai pembanding. Seluruh kartu membuka Statistik. */
export function WeekCard({ days, t, tag }: { days: DayTotal[]; t: T; tag: string }) {
  const today = days[days.length - 1];
  const average = Math.round(days.reduce((sum, d) => sum + d.total, 0) / days.length);
  const max = Math.max(...days.map((d) => d.total), 1);
  const weekday = (date: string, style: "narrow" | "long") =>
    new Intl.DateTimeFormat(tag, { weekday: style, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

  return (
    <Link href="/spending" className="card card-float relative -mt-9 flex items-center gap-4 p-4 md:col-span-2 md:mt-0 md:gap-10 md:px-8 md:py-5">
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-muted md:text-sm">{t("Pengeluaran hari ini")}</span>
        <span className="mt-0.5 block font-display text-xl font-semibold md:text-2xl">
          <FitLine text={formatRupiah(today.total)} />
        </span>
        <span className="mt-0.5 block text-balance text-xs text-muted">{t("Rata-rata {amount}/hari", { amount: formatRupiah(average) })}</span>
      </span>

      <span aria-hidden="true" className="flex w-[44%] shrink-0 gap-1 md:w-96 md:gap-3">
        {days.map((d, i) => {
          const isToday = d === today;
          return (
            <span key={d.date} title={`${weekday(d.date, "long")}: ${formatRupiah(d.total)}`} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
              <span className="flex h-11 w-full items-end justify-center md:h-14">
                {/* Hari tanpa pengeluaran tetap terlihat sebagai garis tipis di dasar. */}
                <span
                  className={`bar-grow block w-full max-w-4 rounded-t-sm md:max-w-6 ${
                    d.total === 0 ? "bg-line" : isToday ? "bg-(--accent-content)" : "bg-[color-mix(in_srgb,var(--accent-content)_38%,var(--surface-solid))]"
                  }`}
                  style={{ height: d.total === 0 ? 3 : `${Math.max(10, (d.total / max) * 100)}%`, animationDelay: `${i * 50}ms` }}
                />
              </span>
              <span className={`text-[0.625rem] leading-none ${isToday ? "font-bold text-ink" : "text-muted"}`}>{weekday(d.date, "narrow")}</span>
            </span>
          );
        })}
      </span>
    </Link>
  );
}
