import Link from "@/components/link";
import { BellIcon, CameraIcon, CashCoinIcon, ChevronIcon, PlusIcon, RobotIcon, SearchIcon, TX_KINDS, UserIcon, WalletIcon, WarnIcon } from "@/components/ui";
import { formatRupiah } from "@/lib/dates";
import { monthLabel } from "@/lib/finance/pace";
import type { BudgetAlert } from "@/lib/finance/queries";
import { dueLabel, type Reminder } from "@/lib/finance/reminders";
import { scanReceipt } from "../transactions/receipt-actions";
import { ReceiptScanner } from "../transactions/receipt-scanner";
import { BudgetForm } from "./budget-form";
import { INTL_TAG } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n/translate";

export type HomeData = {
  name: string;
  month: string;
  daysLeft: number;
  income: number;
  expense: number;
  bills: number;
  // Saldo tabungan (semua waktu), bukan hanya bulan ini.
  savings: number;
  budgetLimit: number;
  budgetSpent: number;
  topCategory: { name: string; total: number } | null;
  categories: { id: string; name: string }[];
  // Tagihan dan cicilan yang sudah terlambat atau jatuh tempo dalam 7 hari.
  reminders: Reminder[];
  // Kategori yang hampir atau sudah melewati budgetnya. Kosong bila peringatan dimatikan.
  budgetAlerts: BudgetAlert[];
};

const MAX_REMINDERS = 3;
const MAX_ALERTS = 3;

/** Satu kalimat tentang kondisi bulan ini. Dihitung dari angka, jadi tidak memanggil AI. */
function insight(d: HomeData, t: T) {
  if (d.expense === 0 && d.income === 0) return t("Belum ada transaksi. Tulis “makan siang 25 ribu” atau foto struknya.");
  if (d.budgetLimit > 0 && d.budgetSpent > d.budgetLimit) {
    return t("Budget bulan ini terlampaui {amount}.", { amount: formatRupiah(d.budgetSpent - d.budgetLimit) });
  }
  if (d.topCategory && d.expense > 0) {
    const share = Math.round((d.topCategory.total / d.expense) * 100);
    return t("{category} paling banyak memakan pengeluaranmu: {share}%.", { category: t(d.topCategory.name), share });
  }
  return t("Belum ada pengeluaran bulan ini.");
}

// Ikon aksi cepat: satu set ikon Bootstrap yang seragam, masing-masing dalam lingkaran
// berwarna lembut. Latar lingkaran dicampur dari warna ikonnya, jadi pas di mode terang dan gelap.
const ActionTile = ({ color, children }: { color: string; children: React.ReactNode }) => (
  <span
    aria-hidden="true"
    className="grid h-12 w-12 place-items-center rounded-full transition-transform duration-200 group-active:scale-90"
    style={{ color, background: `color-mix(in srgb, ${color} 15%, transparent)` }}
  >
    {children}
  </span>
);

const PayActionIcon = () => (
  <ActionTile color="#536dfe">
    <CashCoinIcon width={24} height={24} />
  </ActionTile>
);

const ScanActionIcon = () => (
  <ActionTile color="#fb8a00">
    <CameraIcon width={24} height={24} />
  </ActionTile>
);

const AskActionIcon = () => (
  <ActionTile color="#e0a100">
    <RobotIcon width={24} height={24} />
  </ActionTile>
);

// Garis pemisah pendek di antara item, tidak setinggi kartu.
const actionItem =
  "group relative flex flex-col items-center gap-2 text-xs font-medium text-muted md:flex-row md:justify-center md:gap-3 md:rounded-xl md:py-3 md:text-sm md:transition-colors md:hover:text-accent not-first:before:absolute not-first:before:left-0 not-first:before:top-1/4 not-first:before:h-1/2 not-first:before:w-px not-first:before:bg-line";

export async function HomeView({
  data,
  setBudget,
  payBill,
}: {
  data: HomeData;
  setBudget: (formData: FormData) => void | Promise<void>;
  payBill: (formData: FormData) => void | Promise<void>;
}) {
  const { t, locale } = await getI18n();
  const tag = INTL_TAG[locale];
  const net = data.income - data.expense;
  const hasBudget = data.budgetLimit > 0;
  const remaining = data.budgetLimit - data.budgetSpent;
  const perDay = remaining > 0 ? Math.floor(remaining / data.daysLeft) : 0;
  const question = (text: string) => `/chat?q=${encodeURIComponent(text)}`;
  const minus = (n: number) => (n ? `-${formatRupiah(n)}` : formatRupiah(0));

  const actions = [
    { href: "/pay", label: t("Catat bayar"), Icon: PayActionIcon },
    // Tanpa href: langsung membuka kamera di atas halaman ini.
    { href: null, label: t("Scan struk"), Icon: ScanActionIcon },
    // Langsung ke ruang chat, tanpa layar pembuka.
    { href: "/chat/room", label: t("Tanya AI"), Icon: AskActionIcon },
  ];
  const rows = [
    { tab: "keluar", label: t("Pengeluaran"), value: minus(data.expense), tone: "text-over" },
    { tab: "masuk", label: t("Pemasukan"), value: formatRupiah(data.income), tone: "text-gain" },
    { tab: "tagihan", label: t("Tagihan"), value: minus(data.bills), tone: "text-over" },
    { tab: "tabungan", label: t("Tabungan"), value: formatRupiah(data.savings), tone: "text-[#fb8a00]" },
  ] as const;

  return (
    // HP: satu kolom. Layar lebar (md ke atas): saldo dan aksi cepat selebar halaman, lalu dua kolom di bawahnya.
    // Baris terakhir 1fr menyerap sisa tinggi, jadi kartu di kolom kanan tetap rapat.
    <div className="mx-auto flex w-full max-w-md flex-col md:grid md:max-w-none md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:grid-rows-[auto_auto_auto_1fr] md:gap-5">
      <section
        aria-label={t("Saldo bulan ini")}
        className="-mx-4 -mt-6 bg-hero px-5 pb-16 pt-5 text-hero-ink md:col-span-2 md:mx-0 md:mt-0 md:flex md:flex-row-reverse md:items-center md:justify-between md:gap-8 md:rounded-3xl md:p-8"
      >
        <div className="flex items-center gap-3 md:w-80 md:shrink-0 md:self-start lg:w-96">
          <Link href="/cards" aria-label={t("Kartu saya")} className="grid h-10 w-10 shrink-0 place-items-center rounded-full">
            <WalletIcon />
          </Link>
          <form action="/chat" role="search" className="flex flex-1 items-center gap-2 rounded-full bg-white/20 px-4">
            <SearchIcon width={18} height={18} />
            <input
              name="q"
              maxLength={1000}
              autoComplete="off"
              aria-label={t("Tanya AI soal keuanganmu")}
              placeholder={t("Tanya AI soal uangmu")}
              className="bare-input h-10 w-full min-w-0 bg-transparent text-sm text-hero-ink placeholder:text-white/80"
            />
          </form>
          <Link href="/account" aria-label={t("Akun {name}", { name: data.name })} className="grid h-10 w-10 shrink-0 place-items-center rounded-full md:hidden">
            <UserIcon />
          </Link>
        </div>

        <div className="mt-6 flex flex-col items-center text-center md:mt-0 md:items-start md:text-left">
          <p className="text-xs text-hero-sub md:text-sm">{monthLabel(data.month, tag)}</p>
          <p className="mt-1 font-display text-4xl font-semibold">{formatRupiah(net)}</p>
          <p className="text-xs text-hero-sub">{t("Sisa bulan ini (pemasukan dikurangi pengeluaran)")}</p>
          {hasBudget && (
            <p className="mt-2 rounded-full bg-white/15 px-3 py-1 text-xs">
              {remaining >= 0 ? t("Jatah {amount} per hari", { amount: formatRupiah(perDay) }) : t("Lewat budget {amount}", { amount: formatRupiah(-remaining) })}
            </p>
          )}
          <Link href="/transactions#catat" className="btn mt-4 min-h-10 border-white/80 text-sm text-hero-ink md:mt-5 md:bg-white! md:text-[#1e3ae5]! md:hover:bg-white/90!">
            <PlusIcon width={18} height={18} />
            {t("Catat transaksi")}
          </Link>
        </div>
      </section>

      <nav aria-label={t("Aksi cepat")} className="card relative -mt-9 grid grid-cols-3 py-4 md:col-span-2 md:mt-0 md:p-2">
        {actions.map(({ href, label, Icon }) =>
          href === null ? (
            <ReceiptScanner key={label} icon={<Icon />} label={label} scan={scanReceipt} className={actionItem} />
          ) : (
            <Link key={label} href={href} className={actionItem}>
              <Icon />
              {label}
            </Link>
          ),
        )}
      </nav>

      <div className="md:col-start-2 md:row-start-3 md:flex md:flex-col md:gap-5 md:*:mt-0">
        {data.reminders.length > 0 && (
          <section aria-labelledby="pengingat" className="rise card mt-4 p-4">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#fff1de] text-[#fb8a00] dark:bg-[#40350f] dark:text-[#fdd835]">
                <BellIcon width={18} height={18} className="bell-ring" />
              </span>
              <h2 id="pengingat" className="flex-1 font-display text-base font-semibold">
                {t("Pengingat tagihan")}
              </h2>
              <Link href="/spending?tab=tagihan" className="text-xs font-medium text-accent transition active:opacity-60">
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
                      <p className={`text-xs font-medium ${late ? "text-over" : soon ? "text-[#c77700] dark:text-[#fdd835]" : "text-muted"}`}>
                        {dueLabel(r.diff, t)}
                      </p>
                      <p className="text-xs text-muted">
                        {formatRupiah(r.amount)}
                        {r.plan ? ` · ${t("Cicilan ke-{n} dari {total}", r.plan)}` : ""}
                      </p>
                    </div>
                    {r.payable && (
                      <form action={payBill} className="shrink-0">
                        <input type="hidden" name="id" value={r.id} />
                        <button className="btn btn-primary text-xs" style={{ minHeight: 36, padding: "0 14px", fontSize: "0.8125rem" }}>
                          {t("Bayar")}
                        </button>
                      </form>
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
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate text-sm font-semibold">{t(a.category)}</p>
                      <p className={`shrink-0 text-xs font-semibold ${over ? "text-over" : "text-[#c77700] dark:text-[#fdd835]"}`}>
                        {over ? t("Lewat budget {amount}", { amount: formatRupiah(a.spent - a.limit) }) : t("{pct}% dari budget", { pct: a.percent })}
                      </p>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line" role="img" aria-label={t("{pct} persen", { pct: Math.min(a.percent, 100) })}>
                      <div className={`h-full rounded-full ${over ? "bg-over" : "bg-[#fb8a00]"}`} style={{ width: `${Math.min(a.percent, 100)}%` }} />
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

        <section aria-label={t("Sorotan bulan ini")} className="mt-4 rounded-2xl bg-accent-soft p-4">
          <p className="text-sm">{insight(data, t)}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {[t("Kenapa bulan ini boros?"), t("Bandingkan dengan bulan lalu")].map((text) => (
              <Link key={text} href={question(text)} className="rounded-full bg-surface px-3 py-1.5 text-xs font-medium text-accent">
                {text}
              </Link>
            ))}
          </div>
        </section>
      </div>

      <section aria-labelledby="ringkasan" className="md:col-start-1 md:row-span-2 md:row-start-3">
        <div className="mt-6 flex items-center justify-between md:mt-0 md:h-9">
          <h2 id="ringkasan" className="font-display text-lg font-semibold">{t("Transaksi")}</h2>
          <Link href="/transactions" aria-label={t("Semua transaksi")} className="grid h-9 w-9 place-items-center rounded-full">
            <ChevronIcon />
          </Link>
        </div>
        <ul className="card mt-2 divide-y divide-line px-4">
          {rows.map((row) => {
            const { Icon, tone } = TX_KINDS[row.tab];
            return (
              <li key={row.tab}>
                <Link href={`/spending?tab=${row.tab}`} className="flex items-center gap-3 py-3.5 md:py-4 md:transition-colors md:hover:text-accent">
                  <span className={`grid h-10 w-10 place-items-center rounded-full ${tone}`}>
                    <Icon width={22} height={22} />
                  </span>
                  <span className="text-sm font-medium">{row.label}</span>
                  <span className={`ml-auto text-sm font-medium ${row.tone}`}>{row.value}</span>
                  <ChevronIcon width={16} height={16} className="text-muted" />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="md:col-start-2 md:row-start-4">
        <BudgetForm
          month={monthLabel(data.month, tag)}
          categories={data.categories}
          limit={data.budgetLimit}
          spent={data.budgetSpent}
          action={setBudget}
        />
      </div>
    </div>
  );
}
