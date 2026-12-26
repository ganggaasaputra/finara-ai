import type { Metadata } from "next";
import Link from "@/components/link";
import { PageHeader } from "@/components/page-header";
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
  const rows = await loadExportRows(db, user.id, t, month);

  const income = rows.filter((r) => r.type === "INCOME").reduce((s, r) => s + r.amount, 0);
  const expense = rows.filter((r) => r.type === "EXPENSE").reduce((s, r) => s + r.amount, 0);
  const byCategory = new Map<string, number>();
  for (const r of rows) if (r.type === "EXPENSE") byCategory.set(r.category, (byCategory.get(r.category) ?? 0) + r.amount);
  const categories = [...byCategory.entries()].sort((a, b) => b[1] - a[1]);
  const prev = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);
  const totals = [
    { label: t("Pemasukan"), amount: income, tone: "text-gain" },
    { label: t("Pengeluaran"), amount: expense, tone: "text-over" },
    { label: t("Selisih"), amount: income - expense, tone: "" },
  ];
  const printHint = t("Di dialog cetak, pilih \"Simpan sebagai PDF\" sebagai printer.");
  // Bulan yang isinya hanya pemasukan tidak punya kartu kategori, jadi ringkasannya memakai kedua kolom.
  const wideSummary = rows.length > 0 && categories.length === 0;

  return (
    // Layar lebar: pilihan bulan dan tombol PDF di kepala halaman, ringkasan dan kategori berdampingan, lalu daftarnya selebar halaman.
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 md:grid md:max-w-none md:grid-cols-2 md:gap-5">
      <div className="no-print flex flex-col gap-4 md:col-span-2 md:grid md:grid-cols-[minmax(0,1fr)_13rem_auto] lg:grid-cols-[minmax(0,1fr)_16rem_auto] md:items-center md:gap-y-2">
        <PageHeader title={t("Laporan keuangan")} />

        <nav aria-label={t("Pilih bulan")} className="flex items-center justify-between rounded-2xl bg-paper p-1.5 md:rounded-full md:p-1">
          <Link
            href={`/account/export?month=${prev}`}
            aria-label={monthLabel(prev, tag)}
            className="grid h-10 w-10 place-items-center rounded-xl transition active:scale-90 md:rounded-full md:hover:bg-accent-soft"
          >
            <ChevronIcon width={18} height={18} className="rotate-180" />
          </Link>
          <p className="text-sm font-semibold">{monthLabel(month, tag)}</p>
          {month < now ? (
            <Link
              href={`/account/export?month=${next}`}
              aria-label={monthLabel(next, tag)}
              className="grid h-10 w-10 place-items-center rounded-xl transition active:scale-90 md:rounded-full md:hover:bg-accent-soft"
            >
              <ChevronIcon width={18} height={18} />
            </Link>
          ) : (
            <span className="h-10 w-10" />
          )}
        </nav>

        <PrintButton className="max-md:hidden!" />
        <p className="col-span-3 text-right text-xs text-muted max-md:hidden">{printHint}</p>
      </div>

      <section className={`card p-5 md:p-6 ${wideSummary ? "md:col-span-2" : ""}`}>
        <p className="font-display text-xl font-semibold">Finara AI</p>
        <p className="text-sm text-muted">
          {t("Laporan keuangan")} · {monthLabel(month, tag)}
        </p>
        <p className="break-all text-xs text-muted">{user.email}</p>

        <dl className={`mt-4 grid gap-2 text-sm sm:grid-cols-3 ${wideSummary ? "" : "md:grid-cols-1"}`}>
          {totals.map(({ label, amount, tone }) => (
            <div key={label} className={`flex items-baseline justify-between gap-3 rounded-2xl bg-paper p-3 sm:block ${wideSummary ? "" : "md:flex md:px-4"}`}>
              <dt className="text-xs text-muted md:text-sm">{label}</dt>
              <dd className={`font-semibold tabular-nums sm:mt-1 md:text-base ${wideSummary ? "" : "md:mt-0"} ${tone}`}>{formatRupiah(amount)}</dd>
            </div>
          ))}
        </dl>
      </section>

      {rows.length === 0 ? (
        <p className="card p-6 text-center text-sm text-muted md:grid md:place-items-center">{t("Belum ada transaksi di bulan ini.")}</p>
      ) : (
        <>
          {categories.length > 0 && (
            <section className="card p-5 md:p-6">
              <h2 className="text-sm font-semibold md:text-base">{t("Pengeluaran per kategori")}</h2>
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

          <section className="card p-5 md:col-span-2 md:p-6">
            <h2 className="text-sm font-semibold md:text-base">{t("Daftar transaksi")}</h2>
            <ul className="mt-3 divide-y divide-line text-sm">
              {rows.map((r) => (
                <li key={r.id} className="report-row flex items-start gap-3 py-2 md:items-center md:py-2.5">
                  <span className="w-14 shrink-0 text-xs text-muted md:w-20 md:text-sm">{dayMonth(r.date, tag)}</span>
                  <span className="min-w-0 flex-1 md:grid md:grid-cols-2 md:items-center md:gap-4">
                    <span className="block truncate font-medium">{r.note || t(r.category)}</span>
                    <span className="block text-xs text-muted md:truncate md:text-sm">{[t(r.category), r.fund].filter(Boolean).join(", ")}</span>
                  </span>
                  <span className={`shrink-0 tabular-nums md:w-36 md:text-right ${r.type === "INCOME" ? "text-gain" : "text-over"}`}>
                    {r.type === "INCOME" ? "+" : "−"}
                    {formatRupiah(r.amount)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <div className="no-print md:hidden">
        <PrintButton className="w-full" />
        <p className="mt-2 text-center text-xs text-muted">{printHint}</p>
      </div>
    </div>
  );
}
