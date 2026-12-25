import type { ReactNode } from "react";
import { BillsCard } from "@/components/bills-card";
import Link from "@/components/link";
import { LinkSelect } from "@/components/link-select";
import { MobileHeader } from "@/components/page-header";
import { FundTag } from "@/components/source";
import { TxLines } from "@/components/tx-lines";
import { CategoryAvatar, CategoryLabel, ChevronIcon } from "@/components/ui";
import { formatRupiah, shiftMonth } from "@/lib/dates";
import type { BillItem } from "@/lib/finance/installments";
import { monthLabel } from "@/lib/finance/pace";
import { shortDateTime } from "@/lib/finance/summary";
import { CountUp } from "./count-up";
import { SpendingChart } from "./spending-chart";
import { SpendingTabs } from "./spending-tabs";
import { TABS, type Tab } from "./tabs";
import { INTL_TAG } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";

type SpendingData = {
  tab: Tab;
  month: string;
  currentMonth: string;
  total: number;
  // Kartu kuning: isinya berbeda tiap tab (sisa bulan ini, belum dibayar, ditabung bulan ini).
  second: { label: string; value: number };
  bars: { label: string; total: number }[];
  categories: { name: string; emoji?: string | null; spent: number; limit?: number }[];
  items: { id: string; title: string; category: string; emoji?: string | null; color?: string | null; at: Date; amount: number; income: boolean; fund?: { label: string | null; method: string | null; kind: string; brand: string | null } }[];
  /** Hanya di tab Tagihan bulan berjalan. */
  bills?: BillItem[];
};

/** Tunda animasi masuk tiap bagian, supaya halaman terisi berurutan dari atas. */
const delay = (n: number) => ({ animationDelay: `${n * 70}ms` });

/** Halaman ini hanya informasi. Mencatat, membayar, dan menghapus dilakukan di Transaksi. */
function ManageLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="-mx-2 mt-2 inline-flex items-center gap-1 rounded-full px-2 py-1.5 text-sm font-medium text-accent transition active:opacity-60">
      {children}
      <ChevronIcon width={14} height={14} />
    </Link>
  );
}

export async function SpendingView({ data }: { data: SpendingData }) {
  const { t, locale } = await getI18n();
  const tag = INTL_TAG[locale];
  const current = TABS.find((tab) => tab.id === data.tab)!;
  const title = t(current.label);
  const months = Array.from({ length: 12 }, (_, i) => shiftMonth(data.currentMonth, -i));
  const savings = data.tab === "tabungan";

  // Susunan layar lebar. Daftar tagihan butuh ruang, jadi ia mengambil kolom lebar; panel lain di kolom sempit.
  // Tanpa panel (Pemasukan dan Tabungan), daftar catatan yang mengisi kolom kanan.
  const hasPanels = !!data.bills || data.categories.length > 0;
  const place = data.bills
    ? { chart: "md:col-start-2 md:row-start-3", panels: "md:col-start-1", list: "md:col-start-2 md:row-start-4" }
    : hasPanels
      ? { chart: "md:col-start-1 md:row-start-3", panels: "md:col-start-2", list: "md:col-start-1 md:row-start-4" }
      : { chart: "md:col-start-1 md:row-start-3", panels: "", list: "md:col-start-2 md:row-span-2 md:row-start-3" };

  return (
    // HP: satu kolom. Layar lebar (md ke atas): selebar halaman, isinya dua kolom.
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 md:max-w-none md:gap-5">
      <MobileHeader title={t("Statistik")} />

      <SpendingTabs tab={data.tab} month={data.month} />

      {/* Berganti kunci tiap tab atau bulan berubah, supaya seluruh isinya masuk lagi dengan animasi. */}
      <div
        key={`${data.tab}-${data.month}`}
        className="flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:grid-rows-[auto_auto_auto_1fr] md:items-start md:gap-5"
      >
        <div className="rise flex flex-wrap items-center justify-between gap-2 md:col-span-2" style={delay(0)}>
          <h2 className="font-display text-base font-semibold md:text-lg">{title}</h2>
          <LinkSelect label={t("Bulan")} value={data.month} options={months.map((m) => ({ value: m, label: monthLabel(m, tag), href: `/spending?tab=${data.tab}&bulan=${m}` }))} />
        </div>

        <div className="grid gap-3 min-[360px]:grid-cols-2 md:col-span-2 md:gap-5">
          <div className="rise glass-rim rounded-3xl bg-hero p-4 text-hero-ink md:px-6 md:py-5" style={delay(1)}>
            <p className="text-xs opacity-90 md:text-sm">{t("Total {title}", { title: title.toLowerCase() })}</p>
            <p className="mt-1 font-display text-lg font-semibold md:text-2xl">
              <CountUp value={data.total} />
            </p>
          </div>
          <div className="rise glass-rim rounded-3xl bg-linear-to-b from-[#ffe04d] to-[#fbcf24] p-4 text-[#2a2a2a] md:px-6 md:py-5" style={delay(2)}>
            <p className="text-xs md:text-sm">{data.second.label}</p>
            <p className="mt-1 font-display text-lg font-semibold md:text-2xl">
              <CountUp value={data.second.value} />
            </p>
          </div>
        </div>

        <div className={`rise ${place.chart}`} style={delay(3)}>
          <SpendingChart bars={data.bars} caption={t(savings ? "{title} per bulan" : "{title} per minggu", { title })} />
        </div>

        {hasPanels && (
          <div className={`flex flex-col gap-4 md:row-span-2 md:row-start-3 md:gap-5 ${place.panels}`}>
            {data.bills && (
              <div className="rise" style={delay(4)}>
                <BillsCard bills={data.bills} t={t} tag={tag}>
                  <ManageLink href="/transactions?jenis=tagihan#riwayat">{t("Kelola tagihan di Transaksi")}</ManageLink>
                </BillsCard>
              </div>
            )}

            {data.categories.length > 0 && (
              <section aria-labelledby="kategori" className="card rise p-4" style={delay(5)}>
                <h2 id="kategori" className="font-display text-base font-semibold">
                  {t("Per kategori")}
                </h2>
                <ul className="mt-3 flex flex-col gap-4">
                  {data.categories.map((c, i) => {
                    const over = c.limit !== undefined && c.spent > c.limit;
                    const pct = Math.min(100, Math.round((c.spent / (c.limit ?? Math.max(data.total, 1))) * 100));
                    return (
                      <li key={c.name}>
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                          <span className="min-w-0 wrap-anywhere font-medium">
                            <CategoryLabel name={c.name} emoji={c.emoji}>{t(c.name)}</CategoryLabel>
                          </span>
                          <span className={`tabular-nums ${over ? "text-over" : ""}`}>
                            {formatRupiah(c.spent)}
                            {c.limit !== undefined && <span className="whitespace-nowrap text-muted"> / {formatRupiah(c.limit)}</span>}
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line" role="img" aria-label={t("{pct} persen", { pct })}>
                          <div
                            className={`fill-grow h-full rounded-full ${over ? "bg-over" : "bg-accent"}`}
                            style={{ width: `${pct}%`, animationDelay: `${400 + i * 80}ms` }}
                          />
                        </div>
                        <p className="mt-1 text-right text-[0.6875rem] text-muted">{c.limit !== undefined ? t("{pct}% dari budget", { pct }) : t("{pct}% dari total", { pct })}</p>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
          </div>
        )}

        <section aria-labelledby="daftar" className={`rise ${place.list}`} style={delay(6)}>
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="daftar" className="font-display text-lg font-semibold">
              {savings ? t("Riwayat tabungan") : t("Daftar {title}", { title: title.toLowerCase() })}
            </h2>
            {data.items.length > 0 && <span className="shrink-0 text-xs text-muted">{t("{length} catatan", { length: data.items.length })}</span>}
          </div>
          {data.items.length === 0 ? (
            <div className="card mt-3 flex flex-col items-center gap-2 p-6 text-center">
              <span className={`grid h-12 w-12 place-items-center rounded-full ${current.tone}`}>
                <current.Icon width={24} height={24} />
              </span>
              <p className="text-sm font-semibold">{t("Belum ada data")}</p>
              {savings ? (
                <ManageLink href="/transactions?jenis=tabungan&catat=tabungan#tabungan">{t("Setor lewat Transaksi")}</ManageLink>
              ) : (
                <>
                  <p className="text-sm text-muted">{t("Belum ada catatan di {month}.", { month: monthLabel(data.month, tag) })}</p>
                  {data.tab !== "tagihan" && <ManageLink href="/transactions">{t("Catat di Transaksi")}</ManageLink>}
                </>
              )}
            </div>
          ) : (
            <ul className="card mt-3 divide-y divide-line px-4">
              {data.items.map((tx, i) => (
                <li key={tx.id} className="rise flex items-center gap-3 py-3" style={{ animationDelay: `${450 + Math.min(i, 9) * 45}ms` }}>
                  <CategoryAvatar name={tx.category} emoji={tx.emoji} color={tx.color} />
                  <TxLines title={tx.title} amount={tx.amount} income={tx.income} detail={shortDateTime(tx.at, tag)} fund={tx.fund?.label && <FundTag label={tx.fund.label} method={tx.fund.method} kind={tx.fund.kind} brand={tx.fund.brand} />} />
                </li>
              ))}
            </ul>
          )}
          {savings && data.items.length > 0 && <ManageLink href="/transactions?jenis=tabungan&catat=tabungan#tabungan">{t("Setor atau tarik di Transaksi")}</ManageLink>}
        </section>
      </div>
    </div>
  );
}
