import type { Metadata } from "next";
import Link from "@/components/link";
import { ChevronIcon } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { currentMonth, formatRupiah, isMonth, shiftMonth } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { loadExportRows } from "@/lib/finance/export";
import { monthLabel } from "@/lib/finance/pace";
import { INTL_TAG } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { PrintButton } from "./print-button";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("Laporan keuangan") };
}

const dayMonth = (date: string, tag: string) =>
  new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

/** Laporan satu bulan yang enak dicetak. Tombol "Simpan sebagai PDF" membuka dialog cetak browser. */
export default async function ReportPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { t, locale } = await getI18n();
  const user = await requireUser();
  const sp = await searchParams;
  const now = currentMonth();
  const month = sp.month && isMonth(sp.month) ? sp.month : now;
  const tag = INTL_TAG[locale];

  const db = getDb();
  const rows = await loadExportRows(db, user.id, month);

  const income = rows.filter((r) => r.type === "INCOME").reduce((s, r) => s + r.amount, 0);
  const expense = rows.filter((r) => r.type === "EXPENSE").reduce((s, r) => s + r.amount, 0);
  const byCategory = new Map<string, number>();
  for (const r of rows) if (r.type === "EXPENSE") byCategory.set(r.category, (byCategory.get(r.category) ?? 0) + r.amount);
  const categories = [...byCategory.entries()].sort((a, b) => b[1] - a[1]);
  const prev = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);

  return (
    <div className="report mx-auto flex w-full max-w-2xl flex-col gap-4">
      <header className="no-print relative flex items-center justify-center">
        <Link href="/account" aria-label={t("Kembali")} className="absolute left-0 -ml-2 grid h-10 w-10 place-items-center rounded-full">
          <ChevronIcon width={22} height={22} className="rotate-180" />
        </Link>
        <h1 className="font-display text-lg font-semibold">{t("Laporan keuangan")}</h1>
      </header>

      <nav aria-label={t("Pilih bulan")} className="no-print flex items-center justify-between rounded-2xl bg-paper p-1.5">
        <Link href={`/account/export?month=${prev}`} aria-label={monthLabel(prev, tag)} className="grid h-10 w-10 place-items-center rounded-xl transition active:scale-90">
          <ChevronIcon width={18} height={18} className="rotate-180" />
        </Link>
        <p className="text-sm font-semibold">{monthLabel(month, tag)}</p>
        {month < now ? (
          <Link href={`/account/export?month=${next}`} aria-label={monthLabel(next, tag)} className="grid h-10 w-10 place-items-center rounded-xl transition active:scale-90">
            <ChevronIcon width={18} height={18} />
          </Link>
        ) : (
          <span className="h-10 w-10" />
        )}
      </nav>

      <section className="card p-5">
        <p className="font-display text-xl font-semibold">Finara AI</p>
        <p className="text-sm text-muted">
          {t("Laporan keuangan")} · {monthLabel(month, tag)}
        </p>
        <p className="break-all text-xs text-muted">{user.email}</p>

        <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
          <div className="rounded-2xl bg-paper p-3">
            <dt className="text-xs text-muted">{t("Pemasukan")}</dt>
            <dd className="mt-1 font-semibold tabular-nums text-gain">{formatRupiah(income)}</dd>
          </div>
          <div className="rounded-2xl bg-paper p-3">
            <dt className="text-xs text-muted">{t("Pengeluaran")}</dt>
            <dd className="mt-1 font-semibold tabular-nums text-over">{formatRupiah(expense)}</dd>
          </div>
          <div className="rounded-2xl bg-paper p-3">
            <dt className="text-xs text-muted">{t("Selisih")}</dt>
            <dd className="mt-1 font-semibold tabular-nums">{formatRupiah(income - expense)}</dd>
          </div>
        </dl>
      </section>

      {rows.length === 0 ? (
        <p className="card p-6 text-center text-sm text-muted">{t("Belum ada transaksi di bulan ini.")}</p>
      ) : (
        <>
          {categories.length > 0 && (
            <section className="card p-5">
              <h2 className="text-sm font-semibold">{t("Pengeluaran per kategori")}</h2>
              <ul className="mt-3 divide-y divide-line text-sm">
                {categories.map(([name, total]) => (
                  <li key={name} className="flex justify-between gap-3 py-2">
                    <span>{t(name)}</span>
                    <span className="tabular-nums">{formatRupiah(total)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="card p-5">
            <h2 className="text-sm font-semibold">{t("Daftar transaksi")}</h2>
            <ul className="mt-3 divide-y divide-line text-sm">
              {rows.map((r) => (
                <li key={r.id} className="report-row flex items-start gap-3 py-2">
                  <span className="w-14 shrink-0 text-xs text-muted">{dayMonth(r.date, tag)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{r.note || t(r.category)}</span>
                    <span className="block text-xs text-muted">{t(r.category)}</span>
                  </span>
                  <span className={`shrink-0 tabular-nums ${r.type === "INCOME" ? "text-gain" : "text-over"}`}>
                    {r.type === "INCOME" ? "+" : "−"}
                    {formatRupiah(r.amount)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <div className="no-print">
        <PrintButton />
        <p className="mt-2 text-center text-xs text-muted">{t("Di dialog cetak, pilih \"Simpan sebagai PDF\" sebagai printer.")}</p>
      </div>
    </div>
  );
}
