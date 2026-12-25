import Form from "next/form";
import Link from "@/components/link";
import { FinaraBot } from "@/components/finara-bot";
import { PayBillButton } from "@/components/pay-bill-button";
import { BellIcon, CameraIcon, CardIcon, CategoryLabel, ChevronIcon, FitLine, PlusIcon, TX_KINDS, WarnIcon } from "@/components/ui";
import { formatRupiah } from "@/lib/dates";
import { monthInsight, type MonthFacts } from "@/lib/finance/insight";
import { monthLabel } from "@/lib/finance/pace";
import type { BudgetAlert, DayTotal } from "@/lib/finance/queries";
import { dueLabel, type Reminder } from "@/lib/finance/reminders";
import type { Source } from "@/lib/finance/sources";
import { scanReceipt } from "../transactions/receipt-actions";
import { ReceiptScanner } from "../transactions/receipt-scanner";
import { BudgetForm, type ActiveBudget } from "./budget-form";
import { InsightCard } from "./insight-card";
import { WeekCard } from "./week-card";
import { INTL_TAG } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";

type HomeData = {
  month: string;
  // Pengeluaran 7 hari terakhir, hari ini di urutan akhir.
  days: DayTotal[];
  // Tagihan yang sudah dibayar bulan ini.
  bills: number;
  facts: MonthFacts;
  budgets: ActiveBudget[];
  budgetLimit: number;
  budgetSpent: number;
  categories: { id: string; name: string; emoji: string | null }[];
  // Tagihan dan cicilan yang sudah terlambat atau jatuh tempo dalam 7 hari.
  reminders: Reminder[];
  sources: Source[];
  // Kategori yang hampir atau sudah melewati budgetnya. Kosong bila peringatan dimatikan.
  budgetAlerts: (BudgetAlert & { emoji: string | null })[];
};

const MAX_REMINDERS = 3;
const MAX_ALERTS = 3;
// Permukaan kaca di atas biru, dipakai bersama oleh tombol kartu dan bar tanya. Tulisan putih di atasnya tetap 4,6:1.
const GLASS = "glass-clear touch-light rounded-full";

export async function HomeView({
  data,
  setBudget,
  deleteBudget,
  payBill,
}: {
  data: HomeData;
  setBudget: (formData: FormData) => Promise<{ error?: string }>;
  deleteBudget: (formData: FormData) => Promise<{ error?: string }>;
  payBill: (formData: FormData) => void | Promise<void>;
}) {
  const { t, locale } = await getI18n();
  const tag = INTL_TAG[locale];
  const { income, expense, savings, daysLeft } = data.facts;
  const net = income - expense;
  const hasBudget = data.budgetLimit > 0;
  const remaining = data.budgetLimit - data.budgetSpent;
  const perDay = remaining > 0 ? Math.floor(remaining / daysLeft) : 0;
  const minus = (n: number) => (n ? `-${formatRupiah(n)}` : formatRupiah(0));

  const rows = [
    { tab: "keluar", label: t("Pengeluaran"), value: minus(expense), tone: "text-over" },
    { tab: "masuk", label: t("Pemasukan"), value: formatRupiah(income), tone: "text-gain" },
    { tab: "tagihan", label: t("Tagihan"), value: minus(data.bills), tone: "text-over" },
    { tab: "tabungan", label: t("Tabungan"), value: formatRupiah(savings.balance), tone: "text-warning" },
  ] as const;

  return (
    // HP: satu kolom. Layar lebar (md ke atas): saldo dan pengeluaran hari ini selebar halaman, lalu dua kolom di bawahnya.
    // Baris terakhir 1fr menyerap sisa tinggi, jadi kartu di kolom kanan tetap rapat.
    <div className="mx-auto flex w-full max-w-md flex-col md:grid md:max-w-none md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:grid-rows-[auto_auto_auto_1fr] md:gap-5">
      <section
        aria-label={t("Saldo bulan ini")}
        className="-mx-4 -mt-6 rounded-b-[32px] bg-hero px-5 pb-16 pt-5 text-hero-ink md:glass-rim md:col-span-2 md:mx-0 md:mt-0 md:flex md:flex-row-reverse md:items-center md:justify-between md:gap-8 md:rounded-[32px] md:p-8"
      >
        <div className="flex items-center gap-2.5 md:w-80 md:shrink-0 md:self-start lg:w-96">
          <Link
            href="/sources"
            aria-label={t("Sumber dana")}
            className={`${GLASS} grid h-11 w-11 shrink-0 place-items-center transition hover:bg-white/20 focus-visible:outline-white! active:scale-95`}
          >
            <CardIcon width={20} height={20} />
          </Link>
          {/* Satu bar untuk bertanya. Robotnya tombol kirim: isian dibawa ke ruang chat, dan bila kosong chatnya langsung terbuka. */}
          <Form action="/chat/room" prefetch={false} className={`${GLASS} flex h-11 min-w-0 flex-1 items-center transition focus-within:outline-2 focus-within:outline-white/80`}>
            <input
              name="q"
              maxLength={1000}
              autoComplete="off"
              aria-label={t("Tanya AI soal keuanganmu")}
              placeholder={t("Tanya AI soal uangmu")}
              // 16px di layar sentuh: di bawah itu iPhone memperbesar halaman sendiri saat kolomnya disentuh.
              className="bare-input h-full w-full min-w-0 text-ellipsis bg-transparent pl-4 text-base text-hero-ink pointer-fine:text-sm placeholder:text-sm placeholder:text-hero-ink"
            />
            <button type="submit" aria-label={t("Tanya AI")} className="grid h-11 w-11 shrink-0 place-items-center rounded-full transition-transform duration-200 focus-visible:outline-white! active:scale-90">
              <FinaraBot size={32} priority className="drop-shadow-[0_2px_4px_rgb(10_26_138/0.45)]" />
            </button>
          </Form>
        </div>

        <div className="mt-6 flex flex-col items-center text-center md:mt-0 md:min-w-0 md:flex-1 md:items-start md:text-left">
          <p className="text-xs text-hero-sub md:text-sm">{monthLabel(data.month, tag)}</p>
          <p className="mt-1 w-full font-display text-4xl font-semibold">
            <FitLine text={formatRupiah(net)} />
          </p>
          <p className="text-xs text-hero-sub">{t("Sisa bulan ini")}</p>
          {hasBudget && (
            <p className="glass-clear mt-2 rounded-full px-3 py-1 text-xs">
              {remaining >= 0 ? t("Jatah {amount} per hari", { amount: formatRupiah(perDay) }) : t("Lewat budget {amount}", { amount: formatRupiah(-remaining) })}
            </p>
          )}
          {/* Di HP, Transaksi dan scan sudah ada di menu bawah. */}
          <div className="mt-5 hidden flex-wrap gap-3 md:flex">
            <Link href="/transactions#catat" className="btn min-h-10 bg-white! text-sm text-[#1e3ae5]! hover:bg-white/90!">
              <PlusIcon width={18} height={18} />
              {t("Catat transaksi")}
            </Link>
            <ReceiptScanner
              icon={<CameraIcon width={18} height={18} />}
              label={t("Scan struk")}
              scan={scanReceipt}
              className="btn glass-clear min-h-10 text-sm text-hero-ink! hover:bg-white/20!"
            />
          </div>
        </div>
      </section>

      <WeekCard days={data.days} t={t} tag={tag} />

      <div className="md:col-start-2 md:row-start-3 md:flex md:flex-col md:gap-5 md:*:mt-0">
        {data.reminders.length > 0 && (
          <section aria-labelledby="pengingat" className="rise card mt-4 p-4">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-warning-soft text-warning">
                <BellIcon width={18} height={18} className="bell-ring" />
              </span>
              <h2 id="pengingat" className="flex-1 font-display text-base font-semibold">
                {t("Pengingat tagihan")}
              </h2>
              <Link href="/transactions?jenis=tagihan#riwayat" className="-m-2 rounded-full p-2 shrink-0 text-xs font-medium text-accent transition active:opacity-60">
                {t("Lihat semua")}
              </Link>
            </div>
            <ul className="mt-2 divide-y divide-line">
              {data.reminders.slice(0, MAX_REMINDERS).map((r, i) => {
                const late = r.diff < 0;
                const soon = r.diff >= 0 && r.diff <= 1;
                return (
                  <li key={r.id} className="rise flex items-center gap-3 py-3" style={{ animationDelay: `${120 + i * 70}ms` }}>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{r.name}</p>
                      <p className={`text-xs font-medium ${late ? "text-over" : soon ? "text-warning" : "text-muted"}`}>
                        {dueLabel(r.diff, t)}
                      </p>
                      <p className="text-xs text-muted">
                        {formatRupiah(r.amount)}
                        {r.plan ? ` · ${t("Cicilan ke-{n} dari {total}", r.plan)}` : ""}
                      </p>
                    </div>
                    {r.payable && (
                      <PayBillButton bill={r} sources={data.sources} action={payBill} />
                    )}
                  </li>
                );
              })}
            </ul>
            {data.reminders.length > MAX_REMINDERS && (
              <p className="mt-1 text-xs text-muted">{t("dan {count} tagihan lainnya", { count: data.reminders.length - MAX_REMINDERS })}</p>
            )}
          </section>
        )}

        {data.budgetAlerts.length > 0 && (
          <section aria-labelledby="peringatan-budget" className="rise card mt-4 p-4">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-over-soft text-over">
                <WarnIcon width={18} height={18} />
              </span>
              <h2 id="peringatan-budget" className="flex-1 font-display text-base font-semibold">
                {t("Peringatan budget")}
              </h2>
            </div>
            <ul className="mt-3 flex flex-col gap-4">
              {data.budgetAlerts.slice(0, MAX_ALERTS).map((a, i) => {
                const over = a.spent > a.limit;
                return (
                  <li key={a.category} className="rise" style={{ animationDelay: `${120 + i * 70}ms` }}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <p className="max-w-full truncate text-sm font-semibold">
                        <CategoryLabel name={a.category} emoji={a.emoji}>
                          {t(a.category)}
                        </CategoryLabel>
                      </p>
                      <p className={`shrink-0 text-xs font-semibold ${over ? "text-over" : "text-warning"}`}>
                        {over ? t("Lewat budget {amount}", { amount: formatRupiah(a.spent - a.limit) }) : t("{pct}% dari budget", { pct: a.percent })}
                      </p>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line" role="img" aria-label={t("{pct} persen", { pct: Math.min(a.percent, 100) })}>
                      <div className={`h-full rounded-full ${over ? "bg-over" : "bg-warning-fill"}`} style={{ width: `${Math.min(a.percent, 100)}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-muted">{t("{spent} dari {limit} terpakai", { spent: formatRupiah(a.spent), limit: formatRupiah(a.limit) })}</p>
                  </li>
                );
              })}
            </ul>
            {data.budgetAlerts.length > MAX_ALERTS && (
              <p className="mt-2 text-xs text-muted">{t("dan {count} kategori lainnya", { count: data.budgetAlerts.length - MAX_ALERTS })}</p>
            )}
          </section>
        )}

        <InsightCard insight={monthInsight(data.facts, t)} t={t} />
      </div>

      <section aria-labelledby="ringkasan" className="md:col-start-1 md:row-span-2 md:row-start-3">
        <h2 id="ringkasan" className="mt-6 flex items-center font-display text-lg font-semibold md:mt-0 md:h-9">
          {t("Ringkasan")}
        </h2>
        <ul className="card mt-2 divide-y divide-line px-4">
          {rows.map((row) => {
            const { Icon, tone } = TX_KINDS[row.tab];
            return (
              <li key={row.tab}>
                <Link href={`/spending?tab=${row.tab}`} className="flex items-center gap-3 py-3.5 md:py-4 md:transition-colors md:hover:text-accent">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${tone}`}>
                    <Icon width={22} height={22} />
                  </span>
                  {/* Nominal turun ke bawah labelnya hanya bila keduanya tidak muat sebaris. */}
                  <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 whitespace-nowrap text-sm font-medium">
                    <span>{row.label}</span>
                    <span className={row.tone}>{row.value}</span>
                  </span>
                  <ChevronIcon width={16} height={16} className="shrink-0 text-muted" />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="md:col-start-2 md:row-start-4">
        <BudgetForm
          categories={data.categories}
          budgets={data.budgets}
          limit={data.budgetLimit}
          spent={data.budgetSpent}
          save={setBudget}
          remove={deleteBudget}
        />
      </div>
    </div>
  );
}
