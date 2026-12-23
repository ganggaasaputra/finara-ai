import Link from "@/components/link";
import { ConfirmDelete } from "@/components/confirm-delete";
import { Alert, CategoryAvatar, CheckIcon, ChevronIcon, TX_KINDS, TrashIcon } from "@/components/ui";
import { formatRupiah, shiftMonth } from "@/lib/dates";
import { monthLabel } from "@/lib/finance/pace";
import { shortDateTime } from "@/lib/finance/summary";
import { addBill, changeSaving, deleteBill, deleteSaving, payBill } from "./actions";
import { AddBillForm } from "./add-bill-form";
import { CountUp } from "./count-up";
import { MonthSelect } from "./month-select";
import { SpendingChart } from "./spending-chart";
import { INTL_TAG } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { tr } from "@/lib/i18n/translate";

export const TABS = [
  { id: "keluar", label: tr("Pengeluaran"), ...TX_KINDS.keluar },
  { id: "masuk", label: tr("Pemasukan"), ...TX_KINDS.masuk },
  { id: "tagihan", label: tr("Tagihan"), ...TX_KINDS.tagihan },
  { id: "tabungan", label: tr("Tabungan"), ...TX_KINDS.tabungan },
] as const;
export type Tab = (typeof TABS)[number]["id"];

export type SpendingData = {
  tab: Tab;
  month: string;
  currentMonth: string;
  /** Tanggal hari ini (1-31, WIB). */
  today: number;
  total: number;
  // Kartu kuning: isinya berbeda tiap tab (sisa bulan ini, belum dibayar, ditabung bulan ini).
  second: { label: string; value: number };
  bars: { label: string; total: number }[];
  categories: { name: string; spent: number; limit?: number }[];
  items: { id: string; title: string; category: string; emoji?: string | null; color?: string | null; at: Date; amount: number; income: boolean; removable: boolean }[];
  bills?: {
    id: string;
    name: string;
    amount: number;
    due: number;
    paid: boolean;
    overdue: boolean;
    /** Baru dibuat setelah tanggal jatuh temponya lewat, jadi pembayaran pertamanya bulan depan. */
    later: boolean;
    /** Ada bila ini cicilan bertenor (kredit motor, dll); kosong untuk tagihan rutin tanpa akhir. */
    plan?: { total: number; paidCount: number; remainingMonths: number; remainingAmount: number; finishMonth: string | null; completed: boolean } | null;
  }[];
  flash: { ok?: string; error?: string };
};

const smallButton = { minHeight: 36, padding: "0 14px", fontSize: "0.8125rem" };
const trashButton =
  "grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition hover:bg-over-soft hover:text-over active:scale-90";

/** Tunda animasi masuk tiap bagian, supaya halaman terisi berurutan dari atas. */
const delay = (n: number) => ({ animationDelay: `${n * 70}ms` });

export async function SpendingView({ data }: { data: SpendingData }) {
  const { t, locale } = await getI18n();
  const tag = INTL_TAG[locale];
  const current = TABS.find((tab) => tab.id === data.tab)!;
  const title = t(current.label);
  const months = Array.from({ length: 12 }, (_, i) => shiftMonth(data.currentMonth, -i));
  const savings = data.tab === "tabungan";
  const activePlans = (data.bills ?? []).filter((b) => b.plan && !b.plan.completed);
  const planRemaining = activePlans.reduce((s, b) => s + (b.plan?.remainingAmount ?? 0), 0);

  // Susunan layar lebar. Daftar tagihan butuh ruang, jadi ia mengambil kolom lebar; panel lain di kolom sempit.
  // Tanpa panel (misalnya Pemasukan), daftar catatan yang mengisi kolom kanan.
  const hasPanels = savings || !!data.bills || data.categories.length > 0;
  const place = data.bills
    ? { chart: "md:col-start-2 md:row-start-3", panels: "md:col-start-1", list: "md:col-start-2 md:row-start-4" }
    : hasPanels
      ? { chart: "md:col-start-1 md:row-start-3", panels: "md:col-start-2", list: "md:col-start-1 md:row-start-4" }
      : { chart: "md:col-start-1 md:row-start-3", panels: "", list: "md:col-start-2 md:row-span-2 md:row-start-3" };

  return (
    // HP: satu kolom. Layar lebar (md ke atas): selebar halaman, isinya dua kolom.
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 md:max-w-none md:gap-5">
      {/* Judul tidak ditampilkan, hanya untuk pembaca layar. Di HP tersisa tombol kembali. */}
      <h1 className="sr-only">{t("Statistik")}</h1>
      <Link href="/dashboard" aria-label={t("Kembali")} className="-mb-2 -ml-2 grid h-10 w-10 place-items-center rounded-full transition active:scale-90 md:hidden">
        <ChevronIcon width={22} height={22} className="rotate-180" />
      </Link>

      {data.flash.error && <Alert tone="error">{data.flash.error}</Alert>}
      {data.flash.ok && <Alert tone="success">{data.flash.ok}</Alert>}

      <nav aria-label={t("Jenis")} className="card grid grid-cols-4 gap-1 p-1.5">
        {TABS.map((tab) => {
          const active = data.tab === tab.id;
          return (
            <Link
              key={tab.id}
              href={`/spending?tab=${tab.id}&bulan=${data.month}`}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 text-xs font-medium transition duration-200 active:scale-95 md:flex-row md:justify-center md:gap-3 md:text-sm ${
                active ? "bg-accent-soft font-semibold text-accent" : "text-muted hover:bg-accent-soft/60"
              }`}
            >
              <span className={`grid h-10 w-10 place-items-center rounded-full transition-transform duration-300 ${tab.tone} ${active ? "scale-110" : ""}`}>
                <tab.Icon width={22} height={22} />
              </span>
              {t(tab.label)}
            </Link>
          );
        })}
      </nav>

      {/* Berganti kunci tiap tab atau bulan berubah, supaya seluruh isinya masuk lagi dengan animasi. */}
      <div
        key={`${data.tab}-${data.month}`}
        className="flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:grid-rows-[auto_auto_auto_1fr] md:items-start md:gap-5"
      >
        <div className="rise flex items-center justify-between md:col-span-2" style={delay(0)}>
          <h2 className="font-display text-base font-semibold md:text-lg">{title}</h2>
          <MonthSelect value={data.month} tab={data.tab} options={months.map((m) => ({ value: m, label: monthLabel(m, tag) }))} />
        </div>

        <div className="grid grid-cols-2 gap-3 md:col-span-2 md:gap-5">
          <div className="rise rounded-2xl bg-hero p-4 text-hero-ink shadow-sm md:px-6 md:py-5" style={delay(1)}>
            <p className="text-xs opacity-90 md:text-sm">{t("Total {title}", { title: title.toLowerCase() })}</p>
            <p className="mt-1 break-words font-display text-lg font-semibold md:text-2xl">
              <CountUp value={data.total} />
            </p>
          </div>
          <div className="rise rounded-2xl bg-[#fdd835] p-4 text-[#2a2a2a] shadow-sm md:px-6 md:py-5" style={delay(2)}>
            <p className="text-xs md:text-sm">{data.second.label}</p>
            <p className="mt-1 break-words font-display text-lg font-semibold md:text-2xl">
              <CountUp value={data.second.value} />
            </p>
          </div>
        </div>

        <div className={`rise ${place.chart}`} style={delay(3)}>
          <SpendingChart bars={data.bars} caption={t(savings ? "{title} per bulan" : "{title} per minggu", { title })} />
        </div>

        {hasPanels && (
          <div className={`flex flex-col gap-4 md:row-span-2 md:row-start-3 md:gap-5 ${place.panels}`}>
            {savings && (
              <section aria-labelledby="atur" className="card rise p-4" style={delay(4)}>
                <h2 id="atur" className="font-display text-base font-semibold">
                  {t("Setor atau tarik")}
                </h2>
                <form action={changeSaving} className="mt-3 flex flex-col gap-3">
                  <input name="amount" type="number" inputMode="numeric" min={1} required aria-label={t("Nominal dalam rupiah")} placeholder={t("Nominal (Rp)")} className="input" />
                  <input name="note" maxLength={100} autoComplete="off" aria-label={t("Catatan")} placeholder={t("Catatan, misalnya dana darurat")} className="input" />
                  <div className="grid grid-cols-2 gap-3">
                    <button name="kind" value="deposit" className="btn btn-primary">
                      {t("Setor")}
                    </button>
                    <button name="kind" value="withdraw" className="btn btn-quiet">
                      {t("Tarik")}
                    </button>
                  </div>
                </form>
                <p className="mt-3 text-xs text-muted">{t("Hanya catatan. Setoran dan penarikan tidak mengubah sisa bulan ini.")}</p>
              </section>
            )}

            {data.bills && (
              <section aria-labelledby="rutin" className="card rise p-4" style={delay(4)}>
                <h2 id="rutin" className="font-display text-base font-semibold">
                  {t("Tagihan dan cicilan")}
                </h2>
                {activePlans.length > 0 && (
                  <p className="rise mt-1 text-xs text-muted">
                    {t("Sisa {count} cicilan berjalan:", { count: activePlans.length })} <strong className="text-ink">{formatRupiah(planRemaining)}</strong>
                  </p>
                )}
                {data.bills.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">{t("Belum ada tagihan. Tambahkan listrik, langganan, atau cicilan kendaraan di bawah.")}</p>
                ) : (
                  <ul className="mt-2 divide-y divide-line">
                    {data.bills.map((b, i) => (
                      <li key={b.id} className="rise py-3" style={{ animationDelay: `${300 + i * 50}ms` }}>
                        <div className="flex items-center gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="flex items-center gap-2 text-sm font-semibold">
                              <span className="truncate">{b.name}</span>
                              {b.plan && <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-[0.625rem] font-medium text-accent">{t("Cicilan")}</span>}
                            </p>
                            <p className="text-xs text-muted">
                              {t("Tanggal {due}", { due: b.due })} · {formatRupiah(b.amount)}
                              {b.plan ? t("/bln") : ""}
                            </p>
                            {b.later && <p className="text-xs font-medium text-accent">{t("Pembayaran pertama bulan depan")}</p>}
                          </div>
                          {b.paid ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gain-soft px-3 py-1 text-xs font-medium text-gain">
                              <CheckIcon width={12} height={12} />
                              {b.plan?.completed ? t("Selesai") : t("Lunas")}
                            </span>
                          ) : (
                            <form action={payBill} className="flex shrink-0 items-center gap-2">
                              <input type="hidden" name="id" value={b.id} />
                              {b.overdue && <span className="rounded-full bg-over-soft px-2.5 py-1 text-xs font-medium text-over">{t("Terlambat")}</span>}
                              <button className="btn btn-primary text-xs" style={smallButton}>
                                {t("Bayar")}
                              </button>
                            </form>
                          )}
                          <ConfirmDelete
                            action={deleteBill}
                            fields={{ id: b.id }}
                            label={t(b.plan ? "Hapus cicilan {name}" : "Hapus tagihan {name}", { name: b.name })}
                            title={b.plan ? t("Hapus cicilan?") : t("Hapus tagihan?")}
                            description={t(
                              b.plan
                                ? "Cicilan {name} ({amount}) dihapus dari daftar. Pengeluaran yang sudah dicatat tidak ikut terhapus."
                                : "Tagihan {name} ({amount}) dihapus dari daftar. Pengeluaran yang sudah dicatat tidak ikut terhapus.",
                              { name: b.name, amount: formatRupiah(b.amount) },
                            )}
                            className={trashButton}
                          >
                            <TrashIcon width={16} height={16} />
                          </ConfirmDelete>
                        </div>

                        {b.plan && (
                          <div className="mt-3 rounded-2xl bg-accent-soft/60 p-3">
                            <div className="flex items-baseline justify-between text-xs">
                              <span className="font-medium">
                                {t("{paidCount} dari {total} bulan terbayar", { paidCount: b.plan.paidCount, total: b.plan.total })}</span>
                              <span className="tabular-nums text-muted">{Math.round((b.plan.paidCount / b.plan.total) * 100)}%</span>
                            </div>
                            <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface" role="img" aria-label={t("{paidCount} dari {total} bulan", { paidCount: b.plan.paidCount, total: b.plan.total })}>
                              <div
                                className={`fill-grow h-full rounded-full ${b.plan.completed ? "bg-gain" : "bg-accent"}`}
                                style={{ width: `${(b.plan.paidCount / b.plan.total) * 100}%`, animationDelay: `${400 + i * 80}ms` }}
                              />
                            </div>
                            <p className="mt-2 text-xs text-muted">
                              {b.plan.completed
                                ? t("Semua cicilan sudah lunas.")
                                : t("Sisa {months} bulan ({amount}), selesai sekitar {month}.", {
                                months: b.plan.remainingMonths,
                                amount: formatRupiah(b.plan.remainingAmount),
                                month: monthLabel(b.plan.finishMonth!, tag),
                              })}
                            </p>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                <AddBillForm month={data.currentMonth} today={data.today} action={addBill} />
                <p className="mt-3 text-xs text-muted">{t("Bayar mencatat pengeluaran kategori Tagihan. Tidak ada uang yang dikirim.")}</p>
              </section>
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
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                          <span className="font-medium">{t(c.name)}</span>
                          <span className={`tabular-nums ${over ? "text-over" : ""}`}>
                            {formatRupiah(c.spent)}
                            {c.limit !== undefined && <span className="text-muted"> / {formatRupiah(c.limit)}</span>}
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
          <div className="flex items-baseline justify-between">
            <h2 id="daftar" className="font-display text-lg font-semibold">
              {savings ? t("Riwayat tabungan") : t("Daftar {title}", { title: title.toLowerCase() })}
            </h2>
            {data.items.length > 0 && <span className="text-xs text-muted">{t("{length} catatan", { length: data.items.length })}</span>}
          </div>
          {data.items.length === 0 ? (
            <div className="card mt-3 flex flex-col items-center gap-2 p-6 text-center">
              <span className={`grid h-12 w-12 place-items-center rounded-full ${current.tone}`}>
                <current.Icon width={24} height={24} />
              </span>
              <p className="text-sm font-semibold">{t("Belum ada data")}</p>
              <p className="text-sm text-muted">
                {savings ? t("Isi nominal di atas lalu tekan Setor.") : t("Belum ada catatan di {month}.", { month: monthLabel(data.month, tag) })}
              </p>
              {!savings && data.tab !== "tagihan" && (
                <Link href="/pay" className="mt-1 text-sm font-medium text-accent">
                  {t("Catat pembayaran")}
                </Link>
              )}
            </div>
          ) : (
            <ul className="card mt-3 divide-y divide-line px-4">
              {data.items.map((tx, i) => (
                <li key={tx.id} className="rise flex items-center gap-3 py-3" style={{ animationDelay: `${450 + Math.min(i, 9) * 45}ms` }}>
                  <CategoryAvatar name={tx.category} emoji={tx.emoji} color={tx.color} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{tx.title}</p>
                    <p className="text-xs text-muted">{shortDateTime(tx.at, tag)}</p>
                  </div>
                  <span className={`shrink-0 text-sm font-semibold tabular-nums ${tx.income ? "text-gain" : "text-over"}`}>
                    {tx.income ? "+" : "-"}
                    {formatRupiah(tx.amount)}
                  </span>
                  {tx.removable && (
                    <ConfirmDelete
                      action={deleteSaving}
                      fields={{ id: tx.id }}
                      label={t("Hapus {title}", { title: tx.title })}
                      title={t("Hapus catatan tabungan?")}
                      description={t("{title} ({amount}) dihapus dan saldo tabunganmu ikut berubah.", { title: tx.title, amount: `${tx.income ? "+" : "-"}${formatRupiah(tx.amount)}` })}
                      className={trashButton}
                    >
                      <TrashIcon width={16} height={16} />
                    </ConfirmDelete>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
