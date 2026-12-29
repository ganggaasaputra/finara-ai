import Form from "next/form";
import { cookies } from "next/headers";
import Link from "@/components/link";
import { ConfirmDelete } from "@/components/confirm-delete";
import { LinkSelect } from "@/components/link-select";
import { MobileHeader } from "@/components/page-header";
import { FundTag } from "@/components/source";
import { FundDialog } from "@/components/source-picker";
import { FlashAlert } from "@/components/timed-alert";
import { TxLines } from "@/components/tx-lines";
import { CategoryIcon, PlusIcon, SearchIcon, TrashIcon } from "@/components/ui";
import { QUICK_ADD_ITEMS, QUICK_ADD_MAX } from "@/lib/ai/parse";
import { requireUser } from "@/lib/auth";
import { currentDate, currentMonth, formatRupiah } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { goalsStatus } from "@/lib/finance/goals";
import { HISTORY_FILTERS, HISTORY_LIMIT, historyData, historyQuery } from "@/lib/finance/history";
import { listSources, recentNotes } from "@/lib/finance/queries";
import { SOURCE_KINDS, type Fund, type Source } from "@/lib/finance/sources";
import { readFlash } from "@/lib/flash";
import { INTL_TAG } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n/translate";
import { addTransaction, deleteTransaction, setTransactionFund, suggestCategory } from "./actions";
import { AddBillForm } from "./add-bill-form";
import { BillList } from "./bill-list";
import { addBill, changeSaving, deleteSaving } from "./bill-saving-actions";
import { DayGroups } from "./day-groups";
import { EditTransaction } from "./edit-transaction";
import { ManualForm } from "./manual-form";
import { QuickAdd } from "./quick-add";
import { ReceiptUpload } from "./receipt-upload";
import { SavingForm } from "./saving-form";

const trashButton = "relative -ml-1 -mr-2 grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition hover:bg-over-soft hover:text-over active:scale-90";

const fundOf = (tx: { sourceId: string; method: Fund["method"] | null }): Fund => ({ sourceId: tx.sourceId, method: tx.method ?? (tx.sourceId ? "other" : "cash") });

/** Sumber dana yang sudah dihapus tetap tampil di transaksinya sendiri, supaya hal lain di transaksi itu bisa diubah tanpa menggantinya. */
function sourcesOf(tx: { sourceId: string; sourceName: string; kind: string; brand: string | null }, sources: Source[]): Source[] {
  const kind = SOURCE_KINDS.find((k) => k === tx.kind);
  if (!kind || sources.some((s) => s.id === tx.sourceId)) return sources;
  return [...sources, { id: tx.sourceId, kind, name: tx.sourceName, brand: tx.brand, last4: null }];
}

export default async function TransactionsPage({
  searchParams,
}: {
  /** `catat` membuka formulirnya langsung, dipakai tautan dari Statistik. `ubah` = id transaksi yang dialognya langsung terbuka. */
  searchParams: Promise<{ jenis?: string; q?: string; catat?: string; ubah?: string }>;
}) {
  const { t, locale } = await getI18n();
  const { jenis, q, catat, ubah } = await searchParams;
  const query = historyQuery(jenis, q);
  const { filter, term } = query;
  const user = await requireUser();
  const db = getDb();
  const [categories, sources, recents, { items: goals, general, balance }, { transactions: txs, savings, bills: billItems }] = await Promise.all([
    db.category.findMany({ where: { userId: user.id }, orderBy: { name: "asc" }, select: { id: true, name: true, kind: true, emoji: true } }),
    listSources(db, user.id),
    recentNotes(db, user.id),
    goalsStatus(db, user.id),
    historyData(db, user.id, query, t),
  ]);
  const today = currentDate();
  const month = currentMonth();
  const day = Number(today.slice(8));
  const list = { today, t, tag: INTL_TAG[locale] };
  const count = filter === "tabungan" ? savings.length : txs.length;

  return (
    <div className="flex flex-col gap-6">
      <MobileHeader title={t("Transaksi")} />

      {/* Layar lebar: scan struk di kolom kanan, yang diketik di kolom kiri. */}
      <section
        aria-labelledby="catat"
        className="card flex flex-col gap-5 p-5 sm:p-6 md:grid md:grid-cols-[minmax(0,1fr)_18rem] md:grid-rows-[auto_1fr] md:gap-x-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-x-8"
      >
        <QuickAdd maxLength={QUICK_ADD_MAX} maxItems={QUICK_ADD_ITEMS} />

        <div id="struk" className="scroll-mt-24 border-t border-line pt-5 md:col-start-2 md:row-span-2 md:row-start-1 md:border-l md:border-t-0 md:pl-6 md:pt-0 lg:pl-8">
          <ReceiptUpload />
        </div>

        <div className="flex flex-col gap-4 border-t border-line pt-5">
          <ManualForm
            categories={categories}
            recents={recents}
            sources={sources}
            today={today}
            action={addTransaction}
            suggest={suggestCategory}
          />
          <AddBillForm month={month} today={day} startOpen={catat === "tagihan"} action={addBill} />
          <SavingForm
            balance={balance}
            general={general}
            goals={goals.filter((g) => g.state !== "finished").map(({ id, name, saved }) => ({ id, name, saved }))}
            startOpen={catat === "tabungan"}
            action={changeSaving}
          />
        </div>
      </section>

      <section aria-labelledby="judul-riwayat" className="flex flex-col gap-2">
        <div id="riwayat" className="flex scroll-mt-24 flex-wrap items-center justify-between gap-2">
          <h2 id="judul-riwayat" className="font-display text-lg font-bold">
            {t("Riwayat")}
          </h2>
          <LinkSelect
            label={t("Jenis transaksi")}
            value={filter}
            options={HISTORY_FILTERS.map((f) => ({ value: f.id, label: t(f.label), href: `/transactions?jenis=${f.id}${term ? `&q=${encodeURIComponent(term)}` : ""}#riwayat` }))}
          />
        </div>
        <FlashAlert flash={readFlash(await cookies())} />
        <Form action="/transactions" prefetch={false} scroll={false} role="search" className="field">
          <SearchIcon width={20} height={20} />
          <input type="hidden" name="jenis" value={filter} />
          {/* key: "Hapus filter" ikut mengosongkan kolom ini. */}
          <input key={term} name="q" defaultValue={term} maxLength={60} autoComplete="off" aria-label={t("Cari transaksi")} placeholder={t("Cari catatan, kategori, atau GoPay")} className="input" style={{ borderRadius: 999 }} />
        </Form>
        {billItems.length > 0 && <BillList bills={billItems} sources={sources} t={t} tag={list.tag} />}
        {(filter !== "semua" || term !== "") && txs.length > 0 && (
          <p className="text-sm text-muted">
            {txs.length === HISTORY_LIMIT ? t("{count} transaksi terbaru yang cocok", { count: HISTORY_LIMIT }) : t("{count} transaksi cocok", { count: txs.length })}
          </p>
        )}

        {count === 0 && billItems.length > 0 && (
          <p className="px-1 pt-2 text-sm text-muted">{t("Belum ada pembayaran. Setelah kamu menekan Bayar, pembayarannya tercatat di sini.")}</p>
        )}
        {count === 0 && billItems.length === 0 && <Empty filter={filter} term={term} t={t} />}

        <DayGroups items={savings} {...list}>
          {(s) => (
            <>
              <CategoryIcon name="Tabungan" />
              <TxLines title={s.title} amount={s.amount} income={s.income} detail={s.detail} />
              <ConfirmDelete
                action={deleteSaving}
                fields={{ id: s.id }}
                label={t("Hapus {title}", { title: s.title })}
                title={t("Hapus catatan tabungan?")}
                description={
                  s.moved
                    ? t("{amount} kembali ke tempat asalnya. Saldo tabunganmu tidak berubah.", { amount: formatRupiah(s.amount) })
                    : t("{title} ({amount}) dihapus dan saldo tabunganmu ikut berubah.", { title: s.title, amount: `${s.income ? "+" : "−"}${formatRupiah(s.amount)}` })
                }
                className={trashButton}
              >
                <TrashIcon width={18} height={18} />
              </ConfirmDelete>
            </>
          )}
        </DayGroups>

        <DayGroups items={txs} {...list}>
          {(tx) => (
            <>
              <EditTransaction
                // Kunci yang berganti membuka dialognya juga saat tautan "Ubah" ditekan di halaman ini sendiri.
                key={tx.id === ubah ? "terbuka" : "biasa"}
                id={tx.id}
                title={tx.note || t(tx.category)}
                draft={{ type: tx.type, amount: tx.amount, note: tx.note, categoryId: tx.categoryId, date: tx.date }}
                fund={fundOf(tx)}
                bill={tx.paidBill}
                categories={categories}
                sources={sourcesOf(tx, sources)}
                startOpen={tx.id === ubah}
              />
              <CategoryIcon name={tx.category} emoji={tx.emoji} />
              <TxLines
                title={tx.note || t(tx.category)}
                amount={tx.amount}
                income={tx.type === "INCOME"}
                detail={t(tx.category)}
                fund={
                  // Ketuk untuk mengisi atau mengganti. Ajakan mengisi hanya muncul kalau sudah ada yang bisa dipilih.
                  (tx.fund || sources.length > 0) && (
                    <FundDialog
                      action={setTransactionFund}
                      fields={{ id: tx.id }}
                      sources={sources}
                      type={tx.type}
                      initial={fundOf(tx)}
                      label={tx.fund ? t("Ganti sumber dana {title}, sekarang {fund}", { title: tx.note || t(tx.category), fund: tx.fund }) : t("Isi sumber dana {title}", { title: tx.note || t(tx.category) })}
                      title={t("Sumber dana")}
                      description={`${tx.note || t(tx.category)}, ${formatRupiah(tx.amount)}`}
                      confirmText={t("Simpan")}
                      className="relative z-1 flex min-w-0 max-w-full rounded-md transition after:absolute after:-inset-x-1 after:-inset-y-2.5 hover:opacity-70 active:scale-95"
                    >
                      {tx.fund ? (
                        <FundTag label={tx.fund} method={tx.method} kind={tx.kind} brand={tx.brand} />
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[0.8125rem] text-muted">
                          <PlusIcon width={14} height={14} />
                          {t("Sumber dana")}
                        </span>
                      )}
                    </FundDialog>
                  )
                }
              />
              <ConfirmDelete
                action={deleteTransaction}
                fields={{ id: tx.id }}
                label={t("Hapus {title}", { title: tx.note || t(tx.category) })}
                title={t("Hapus transaksi?")}
                description={t("{title} ({amount}) dihapus dari catatanmu. Tindakan ini tidak bisa dibatalkan.", {
                  title: tx.note || t(tx.category),
                  amount: `${tx.type === "INCOME" ? "+" : "−"}${formatRupiah(tx.amount)}`,
                })}
                className={trashButton}
              >
                <TrashIcon width={18} height={18} />
              </ConfirmDelete>
            </>
          )}
        </DayGroups>
      </section>
    </div>
  );
}

/** Keterangan saat daftarnya kosong, sesuai pilihan jenisnya. */
function Empty({ filter, term, t }: { filter: (typeof HISTORY_FILTERS)[number]["id"]; term: string; t: T }) {
  const [title, hint] = term
    ? [t("Tidak ada catatan yang cocok"), null]
    : filter === "tagihan"
      ? [t("Belum ada tagihan"), t("Tambahkan listrik, langganan, atau cicilan lewat “Tambah tagihan atau cicilan” di atas.")]
      : filter === "tabungan"
        ? [t("Belum ada tabungan"), t("Catat setoran pertamamu lewat “Setor atau tarik tabungan” di atas.")]
        : filter === "semua"
          ? [t("Belum ada transaksi"), t("Tulis satu kalimat di atas, misalnya “kopi 18 ribu”, untuk mulai.")]
          : [t("Tidak ada catatan yang cocok"), null];
  return (
    <div className="card p-6 text-center">
      <p className="font-display font-bold">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-muted">
        {hint ?? (
          <Link href="/transactions#riwayat" className="font-medium text-accent">
            {t("Hapus filter")}
          </Link>
        )}
      </p>
    </div>
  );
}
