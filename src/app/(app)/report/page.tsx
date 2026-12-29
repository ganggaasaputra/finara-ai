import type { Metadata } from "next";
import type { ReactNode } from "react";
import { FeatureHeader } from "@/components/feature-header";
import { ReportIcon } from "@/components/feature-icons";
import { InOutChart } from "@/components/in-out-chart";
import Link from "@/components/link";
import { LinkSelect } from "@/components/link-select";
import { ScoreRing } from "@/components/score-ring";
import { CategoryLabel, CheckIcon, ChevronIcon, FileTextIcon, FitLine, Meter } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { currentMonth, formatRupiah, isMonth, shiftMonth } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { monthLabel, percentText, shortMonth } from "@/lib/finance/pace";
import { monthlyReport, type MonthlyReport } from "@/lib/finance/report";
import { LEVEL_LABEL } from "@/lib/finance/score-text";
import { INTL_TAG } from "@/lib/i18n/config";
import { getI18n, getT } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n/translate";
import { AllRows } from "./all-rows";
import { PrintButton } from "./print-button";

/** Transaksi yang langsung tampil di layar. Sisanya menunggu tombol, tetapi selalu ikut tercetak. */
const FIRST_ROWS = 10;

/** Di kertas, kartu yang isinya bisa panjang selebar halaman, di bawah grafik dan ringkasan. Daftarnya menjadi dua kolom. */
const WIDE_ON_PAPER = "print:order-1 print:col-span-2";
const TWO_COLUMNS_ON_PAPER = "print:grid print:grid-cols-2 print:gap-x-8";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Laporan keuangan") };
}

const dayMonth = (date: string, tag: string) => new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

/** Naik atau turun berapa persen. null bila tidak ada pembandingnya. */
const change = (now: number, before: number) => (before > 0 ? Math.round(((now - before) / before) * 100) : null);

export default async function ReportPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { t, locale } = await getI18n();
  const tag = INTL_TAG[locale];
  const user = await requireUser();
  const asked = (await searchParams).month;
  const now = currentMonth();
  const month = asked && isMonth(asked) && asked <= now ? asked : now;
  const report = await monthlyReport(getDb(), user.id, month, t);
  const months = Array.from({ length: 12 }, (_, i) => shiftMonth(now, -i));
  if (!months.includes(month)) months.push(month);

  const head = (
    <>
      <FeatureHeader title={t("Laporan keuangan")} />
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <LinkSelect replace label={t("Bulan")} value={month} options={months.map((m) => ({ value: m, label: monthLabel(m, tag), href: `/report?month=${m}` }))} />
        {report.rows.length > 0 && (
          <div className="flex gap-2">
            {/* Link biasa (bukan next/link): ini unduhan file, bukan perpindahan halaman. */}
            <a href={`/api/export/csv?month=${month}`} download className="btn btn-quiet min-h-10! px-4! text-sm">
              <FileTextIcon width={18} height={18} className="max-md:hidden" />
              CSV
            </a>
            <PrintButton />
          </div>
        )}
      </div>
    </>
  );

  if (report.rows.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 md:max-w-none md:gap-5">
        {head}
        <section className="rise card flex flex-col items-center px-5 py-10 text-center">
          <ReportIcon width={48} height={48} className="text-accent" />
          <h2 className="mt-3 font-display text-lg font-semibold">{t("Belum ada catatan di {month}", { month: monthLabel(month, tag) })}</h2>
          <p className="mt-1 max-w-sm text-pretty text-sm text-muted">{t("Laporannya terisi sendiri dari transaksi yang kamu catat.")}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link href="/transactions#catat" className="btn btn-primary">
              {t("Catat transaksi")}
            </Link>
            <Link href="/transactions/import" className="btn btn-quiet">
              {t("Impor mutasi")}
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    // HP: satu kolom. Layar lebar: grafik dan kategori di kiri, ringkasan, tagihan, dan tabungan di kanan.
    <div className="report mx-auto flex w-full max-w-md flex-col gap-4 md:max-w-none md:gap-5 print:max-w-none print:gap-3">
      <div className="contents print:hidden">{head}</div>
      <div className="hidden items-end justify-between gap-4 print:flex">
        <p className="font-display text-xl font-semibold">Finara AI</p>
        <p className="text-right text-xs text-muted">
          {t("Laporan keuangan")}, {monthLabel(month, tag)}
          <br />
          {user.email}
        </p>
      </div>

      <Summary report={report} t={t} tag={tag} />

      <div className="flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:items-start md:gap-5 print:grid print:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] print:items-start print:gap-3">
        <div className="flex flex-col gap-4 md:gap-5 print:contents">
          <section className="rise card report-row p-4" style={{ animationDelay: "70ms" }}>
            <InOutChart key={month} months={report.trend} />
          </section>
          <Categories report={report} t={t} tag={tag} />
        </div>
        <div className="flex flex-col gap-4 md:gap-5 print:contents">
          <Facts report={report} t={t} tag={tag} />
          <Bills report={report} t={t} tag={tag} />
          <Savings report={report} t={t} />
        </div>
      </div>

      <Transactions report={report} t={t} tag={tag} />
    </div>
  );
}

type Part = { report: MonthlyReport; t: T; tag: string };

function Summary({ report, t, tag }: Part) {
  const { income, expense, net, before, score } = report;
  const rows = [
    { label: t("Pemasukan"), amount: income, before: before?.income ?? 0 },
    { label: t("Pengeluaran"), amount: expense, before: before?.expense ?? 0 },
  ];
  const verdict =
    income === 0
      ? t("Belum ada pemasukan yang dicatat.")
      : net < 0
        ? t("Pengeluaranmu {pct}% dari pemasukan.", { pct: Math.round((expense / income) * 100) })
        : t("Kamu menyisakan {pct}% dari pemasukan.", { pct: Math.round((net / income) * 100) });
  return (
    <section aria-label={t("Ringkasan")} className="rise glass-rim report-row flex flex-col gap-4 rounded-[32px] bg-hero p-5 text-hero-ink md:flex-row md:items-center md:justify-between md:gap-8 md:px-7 md:py-6 print:flex-row print:items-center print:justify-between print:gap-6 print:rounded-3xl">
      <div className="flex min-w-0 items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs text-hero-sub md:text-sm">{net >= 0 ? t("Sisa uang") : t("Kekurangan uang")}</p>
          <p className="mt-0.5 font-display text-3xl font-semibold">
            <FitLine text={formatRupiah(Math.abs(net))} />
          </p>
          <p className="mt-1 text-sm text-hero-sub">{verdict}</p>
        </div>
        {score && (
          <Link href="/score" aria-label={t("Skor Cash Flow {score} dari 100, {level}", { score: score.score, level: t(LEVEL_LABEL[score.level]).toLowerCase() })} className="flex shrink-0 flex-col items-center rounded-2xl transition active:scale-95">
            <ScoreRing score={score.score} size={76} label="" />
            <span className="-mt-2 text-[0.6875rem] font-medium">{t(LEVEL_LABEL[score.level])}</span>
          </Link>
        )}
      </div>
      <dl className="grid grid-cols-2 gap-3 border-t border-white/20 pt-4 md:w-1/2 md:border-l md:border-t-0 md:pl-8 md:pt-0 print:w-1/2 print:border-t-0 print:pt-0">
        {rows.map((row) => {
          const pct = change(row.amount, row.before);
          return (
            <div key={row.label} className="min-w-0">
              <dt className="text-xs text-hero-sub md:text-sm">{row.label}</dt>
              <dd className="mt-0.5 font-display text-base font-semibold tabular-nums md:text-lg">
                <FitLine text={formatRupiah(row.amount)} />
              </dd>
              {pct !== null && (
                <dd className="mt-0.5 text-xs text-hero-sub">
                  {pct === 0 ? t("Sama dengan bulan sebelumnya") : pct > 0 ? t("Naik {pct}% dari bulan sebelumnya", { pct }) : t("Turun {pct}% dari bulan sebelumnya", { pct: -pct })}
                </dd>
              )}
            </div>
          );
        })}
        {before?.until && (
          <p className="col-span-2 text-[0.6875rem] text-hero-sub">
            {t("Dibandingkan dengan 1–{day} {month}.", { day: before.until, month: monthLabel(shiftMonth(report.month, -1), tag) })}
          </p>
        )}
      </dl>
    </section>
  );
}

/** `report-row` = tidak terpotong di pergantian halaman kertas. Kartu yang isinya bisa panjang tidak memakainya, cukup barisnya. */
function Card({ title, link, delay, className = "report-row", children }: { title: string; link?: { href: string; text: string }; delay: number; className?: string; children: ReactNode }) {
  return (
    <section className={`rise card p-4 ${className}`} style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-base font-semibold">{title}</h2>
        {link && (
          <Link href={link.href} className="no-print -my-1.5 -mr-2 inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1.5 text-sm font-medium text-accent transition active:opacity-60">
            {link.text}
            <ChevronIcon width={14} height={14} />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function Categories({ report, t, tag }: Part) {
  const { categories, expense, current, month } = report;
  if (categories.length === 0) return null;
  const last = shortMonth(shiftMonth(month, -1), tag);
  return (
    <Card title={t("Ke mana uangmu pergi")} link={current ? { href: "/budget", text: t("Budget") } : undefined} delay={140} className={WIDE_ON_PAPER}>
      <ul className={`mt-3 flex flex-col gap-4 ${TWO_COLUMNS_ON_PAPER}`}>
        {categories.map((c, i) => {
          const over = c.limit !== null && c.amount > c.limit;
          const whole = Math.max(1, c.limit ?? expense);
          const pct = percentText(c.amount, whole);
          const diff = c.amount - c.before;
          return (
            <li key={c.name} className="report-row">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                <span className="min-w-0 wrap-anywhere font-medium">
                  <CategoryLabel name={c.name} emoji={c.emoji}>
                    {t(c.name)}
                  </CategoryLabel>
                </span>
                <span className={`tabular-nums ${over ? "font-semibold text-over" : ""}`}>
                  {formatRupiah(c.amount)}
                  {c.limit !== null && <span className="whitespace-nowrap font-normal text-muted"> / {formatRupiah(c.limit)}</span>}
                </span>
              </div>
              <div className="mt-1.5">
                <Meter percent={(c.amount / whole) * 100} label={t("{pct} persen", { pct })} tone={over ? "bg-over" : "bg-accent"} delay={300 + i * 60} />
              </div>
              <div className="mt-1 flex justify-between gap-3 text-[0.6875rem] text-muted">
                <span>{c.before > 0 && diff !== 0 && (diff > 0 ? t("{amount} lebih banyak dari {month}", { amount: formatRupiah(diff), month: last }) : t("{amount} lebih sedikit dari {month}", { amount: formatRupiah(-diff), month: last }))}</span>
                <span className="shrink-0">{c.limit !== null ? t("{pct}% dari budget", { pct }) : t("{pct}% dari total", { pct })}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function Facts({ report, t, tag }: Part) {
  const { perDay, largest, rows } = report;
  return (
    <Card title={t("Sekilas")} delay={105}>
      <dl className="mt-2 divide-y divide-line text-sm">
        <div className="flex items-baseline justify-between gap-3 py-2.5">
          <dt className="text-muted">{t("Pengeluaran per hari")}</dt>
          <dd className="font-semibold tabular-nums">{formatRupiah(perDay)}</dd>
        </div>
        {largest && (
          <div className="flex items-baseline justify-between gap-3 py-2.5">
            <dt className="min-w-0 text-muted">
              {t("Pengeluaran terbesar")}
              <span className="block truncate text-xs">
                {largest.note || t(largest.category)}, {dayMonth(largest.date, tag)}
              </span>
            </dt>
            <dd className="shrink-0 font-semibold tabular-nums">{formatRupiah(largest.amount)}</dd>
          </div>
        )}
        <div className="flex items-baseline justify-between gap-3 pt-2.5">
          <dt className="text-muted">{t("Jumlah transaksi")}</dt>
          <dd className="font-semibold tabular-nums">{rows.length}</dd>
        </div>
      </dl>
    </Card>
  );
}

function Bills({ report, t, tag }: Part) {
  const { paid, unpaid } = report.bills;
  if (paid.length + unpaid.length === 0) return null;
  return (
    <Card title={t("Tagihan")} link={report.current ? { href: "/transactions?jenis=tagihan#riwayat", text: unpaid.length > 0 ? t("Bayar") : t("Kelola") } : undefined} delay={175} className={`report-row ${WIDE_ON_PAPER}`}>
      <ul className={`mt-2 divide-y divide-line text-sm print:divide-y-0 ${TWO_COLUMNS_ON_PAPER}`}>
        {unpaid.map((b) => (
          <li key={b.id} className="report-row flex items-baseline justify-between gap-3 py-2.5">
            <span className="min-w-0 wrap-anywhere">
              {b.name}
              <span className={`block text-pretty text-xs ${b.overdue ? "font-medium text-over" : "text-muted"}`}>
                {b.overdue ? t("Terlambat, jatuh tempo tanggal {due}", { due: b.due }) : t("Belum dibayar, jatuh tempo tanggal {due}", { due: b.due })}
              </span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums">{formatRupiah(b.amount)}</span>
          </li>
        ))}
        {paid.map((b) => (
          <li key={b.id} className="report-row flex items-baseline justify-between gap-3 py-2.5">
            <span className="min-w-0 wrap-anywhere">
              {b.name}
              <span className="flex items-center gap-1 text-xs text-gain">
                <CheckIcon width={12} height={12} />
                {b.date ? t("Dibayar {date}", { date: dayMonth(b.date, tag) }) : t("Lunas")}
              </span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums">{formatRupiah(b.amount)}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Savings({ report, t }: Omit<Part, "tag">) {
  const { balance, added, goals } = report.savings;
  if (balance === 0 && added === 0 && goals.length === 0) return null;
  return (
    <Card title={t("Tabungan dan target")} link={report.current ? { href: "/goals", text: t("Target") } : undefined} delay={210} className={`report-row ${WIDE_ON_PAPER}`}>
      <dl className="mt-3 grid grid-cols-2 gap-3 text-sm print:gap-x-8">
        <div className="min-w-0">
          <dt className="text-xs text-muted">{t("Saldo tabungan")}</dt>
          <dd className="mt-0.5 font-semibold tabular-nums">
            <FitLine text={formatRupiah(balance)} />
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs text-muted">{added >= 0 ? t("Ditabung") : t("Diambil")}</dt>
          <dd className="mt-0.5 font-semibold tabular-nums">
            <FitLine text={formatRupiah(Math.abs(added))} />
          </dd>
        </div>
      </dl>
      {goals.length > 0 && (
        <ul className={`mt-3 flex flex-col gap-4 border-t border-line pt-3 ${TWO_COLUMNS_ON_PAPER}`}>
          {goals.map((g, i) => (
            <li key={g.id} className="report-row text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 wrap-anywhere font-medium">{g.name}</span>
                <span className={`shrink-0 tabular-nums ${g.state === "finished" ? "text-xs font-medium text-gain" : "text-muted"}`}>{g.state === "finished" ? t("Selesai") : `${g.percent}%`}</span>
              </div>
              <div className="mt-1.5">
                <Meter percent={g.percent} label={t("{pct} persen", { pct: g.percent })} tone={g.percent >= 100 ? "bg-gain" : "bg-accent"} delay={350 + i * 60} />
              </div>
              {g.state !== "finished" && <p className="mt-1 text-[0.6875rem] text-muted">{t("{saved} dari {target}", { saved: formatRupiah(g.saved), target: formatRupiah(g.target) })}</p>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Transactions({ report, t, tag }: Part) {
  const { rows } = report;
  // Satu atau dua baris yang tersisa tidak layak disembunyikan di balik tombol.
  const long = rows.length > FIRST_ROWS + 2;
  const list = (
    <ul className="mt-2 divide-y divide-line text-sm print:text-xs">
      {rows.map((r, i) => (
        <li key={r.id} className={`report-row flex items-start gap-3 py-2 md:items-center md:py-2.5 print:items-center print:py-1! ${long && i >= FIRST_ROWS ? "in-data-short:hidden print:flex!" : ""}`}>
          <span className="w-14 shrink-0 text-xs text-muted md:w-20 md:text-sm">{dayMonth(r.date, tag)}</span>
          <span className="min-w-0 flex-1 md:grid md:grid-cols-2 md:items-center md:gap-4 print:grid print:grid-cols-2 print:items-center print:gap-4">
            <span className="block truncate font-medium">{r.note || t(r.category)}</span>
            <span className="block text-xs text-muted md:truncate md:text-sm">{[t(r.category), r.fund].filter(Boolean).join(", ")}</span>
          </span>
          <span className={`shrink-0 tabular-nums md:w-36 md:text-right print:w-28 print:text-right ${r.type === "INCOME" ? "text-gain" : ""}`}>
            {r.type === "INCOME" ? "+" : "−"}
            {formatRupiah(r.amount)}
          </span>
        </li>
      ))}
    </ul>
  );
  return (
    <Card title={t("Daftar transaksi")} delay={245} className="">
      {long ? <AllRows count={rows.length}>{list}</AllRows> : list}
    </Card>
  );
}
