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
import { QUICK_ADD_MAX } from "@/lib/ai/parse";
import { requireUser } from "@/lib/auth";
import { currentDate, currentMonth, formatRupiah, wibDate } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { billItem } from "@/lib/finance/installments";
import { listSources, recentNotes } from "@/lib/finance/queries";
import { asMethod, fundLabel, METHOD_LABEL, METHODS } from "@/lib/finance/sources";
import { readFlash } from "@/lib/flash";
import { INTL_TAG } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { tr, type T } from "@/lib/i18n/translate";
import { addTransaction, deleteTransaction, setTransactionFund, suggestCategory } from "./actions";
import { AddBillForm } from "./add-bill-form";
import { BillList } from "./bill-list";
import { addBill, changeSaving, deleteSaving } from "./bill-saving-actions";
import { DayGroups } from "./day-groups";
import { ManualForm } from "./manual-form";
import { QuickAdd } from "./quick-add";
import { ReceiptUpload } from "./receipt-upload";
import { SavingForm } from "./saving-form";

const FILTERS = [
  { id: "semua", label: tr("Semua") },
  { id: "keluar", label: tr("Pengeluaran") },
  { id: "masuk", label: tr("Pemasukan") },
  { id: "tagihan", label: tr("Tagihan") },
  { id: "tabungan", label: tr("Tabungan") },
] as const;
const LIMIT = 100;
const trashButton = "-ml-1 -mr-2 grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition hover:bg-over-soft hover:text-over active:scale-90";

export default async function TransactionsPage({
  searchParams,
}: {
  /** `catat` membuka formulirnya langsung, dipakai tautan dari Statistik. */
  searchParams: Promise<{ jenis?: string; q?: string; catat?: string }>;
}) {
  const { t, locale } = await getI18n();
  const { jenis, q, catat } = await searchParams;
  const filter = FILTERS.find((f) => f.id === jenis)?.id ?? "semua";
  const term = (q ?? "").trim().slice(0, 60);
  const user = await requireUser();
  const db = getDb();
  const contains = { contains: term, mode: "insensitive" as const };
  // "qris" atau "tunai" di kolom cari berarti cara bayarnya.
  const methods = METHODS.filter((m) => m === term.toLowerCase() || METHOD_LABEL[m].toLowerCase() === term.toLowerCase() || t(METHOD_LABEL[m]).toLowerCase() === term.toLowerCase());
  const [categories, sources, recents, rows, bills, savingRows, savingBalance] = await Promise.all([
    db.category.findMany({ where: { userId: user.id }, orderBy: { name: "asc" } }),
    listSources(db, user.id),
    recentNotes(db, user.id),
    db.transaction.findMany({
      where: {
        userId: user.id,
        ...(filter === "keluar" ? { type: "EXPENSE" as const } : {}),
        ...(filter === "masuk" ? { type: "INCOME" as const } : {}),
        ...(filter === "tagihan" ? { category: { name: "Tagihan" } } : {}),
        ...(term
          ? {
              OR: [
                { note: contains },
                { category: { name: contains } },
                { account: { name: contains, kind: { not: "cash" } } },
                ...(methods.length > 0 ? [{ method: { in: methods } }] : []),
              ],
            }
          : {}),
      },
      orderBy: { occurredAt: "desc" },
      // Tabungan bukan transaksi: take 0 menghindari query yang sia-sia.
      take: filter === "tabungan" ? 0 : LIMIT,
      include: { category: true, account: { select: { id: true, name: true, kind: true, brand: true } } },
    }),
    // Riwayat hanya berisi pembayaran, jadi daftar tagihannya sendiri diambil terpisah.
    filter === "tagihan"
      ? db.bill.findMany({
          where: { userId: user.id, ...(term ? { name: contains } : {}) },
          orderBy: [{ dueDay: "asc" }, { name: "asc" }],
        })
      : [],
    filter === "tabungan"
      ? db.saving.findMany({ where: { userId: user.id, ...(term ? { note: contains } : {}) }, orderBy: { createdAt: "desc" }, take: LIMIT })
      : [],
    db.saving.aggregate({ where: { userId: user.id }, _sum: { amount: true } }),
  ]);
  // Tanggal dikelompokkan menurut WIB, sama dengan label "Hari ini".
  const txs = rows.map((row) => ({
    id: row.id,
    date: wibDate(row.occurredAt),
    type: row.type,
    amount: row.amount,
    note: row.note,
    category: row.category?.name ?? tr("Tanpa kategori"),
    emoji: row.category?.emoji ?? null,
    kind: row.account.kind,
    brand: row.account.brand,
    fund: fundLabel(row.account, row.method, t),
    sourceId: row.account.kind === "cash" ? "" : row.account.id,
    method: asMethod(row.method),
  }));
  const savings = savingRows.map((s) => {
    const kind = s.amount > 0 ? t("Setoran") : t("Penarikan");
    return {
      id: s.id,
      date: wibDate(s.createdAt),
      title: s.note || kind,
      detail: s.note ? kind : t("Tabungan"),
      amount: Math.abs(s.amount),
      income: s.amount > 0,
    };
  });
  const today = currentDate();
  const month = currentMonth();
  const day = Number(today.slice(8));
  const billItems = bills.map((b) => billItem(b, month, day)).sort((a, b) => Number(a.paid) - Number(b.paid));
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
        <QuickAdd maxLength={QUICK_ADD_MAX} />

        <div id="struk" className="scroll-mt-24 border-t border-line pt-5 md:col-start-2 md:row-span-2 md:row-start-1 md:border-l md:border-t-0 md:pl-6 md:pt-0 lg:pl-8">
          <ReceiptUpload />
        </div>

        <div className="flex flex-col gap-4 border-t border-line pt-5">
          <ManualForm
            categories={categories.map(({ id, name, kind, emoji }) => ({ id, name, kind, emoji }))}
            recents={recents}
            sources={sources}
            today={today}
            action={addTransaction}
            suggest={suggestCategory}
          />
          <AddBillForm month={month} today={day} startOpen={catat === "tagihan"} action={addBill} />
          <SavingForm balance={savingBalance._sum.amount ?? 0} startOpen={catat === "tabungan"} action={changeSaving} />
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
            options={FILTERS.map((f) => ({ value: f.id, label: t(f.label), href: `/transactions?jenis=${f.id}${term ? `&q=${encodeURIComponent(term)}` : ""}#riwayat` }))}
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
            {txs.length === LIMIT ? t("{count} transaksi terbaru yang cocok", { count: LIMIT }) : t("{count} transaksi cocok", { count: txs.length })}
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
                description={t("{title} ({amount}) dihapus dan saldo tabunganmu ikut berubah.", { title: s.title, amount: `${s.income ? "+" : "−"}${formatRupiah(s.amount)}` })}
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
                      initial={{ sourceId: tx.sourceId, method: tx.method ?? (tx.sourceId ? "other" : "cash") }}
                      label={tx.fund ? t("Ganti sumber dana {title}, sekarang {fund}", { title: tx.note || t(tx.category), fund: tx.fund }) : t("Isi sumber dana {title}", { title: tx.note || t(tx.category) })}
                      title={t("Sumber dana")}
                      description={`${tx.note || t(tx.category)}, ${formatRupiah(tx.amount)}`}
                      confirmText={t("Simpan")}
                      className="relative flex min-w-0 max-w-full rounded-md transition after:absolute after:-inset-x-1 after:-inset-y-2.5 hover:opacity-70 active:scale-95"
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
function Empty({ filter, term, t }: { filter: (typeof FILTERS)[number]["id"]; term: string; t: T }) {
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
