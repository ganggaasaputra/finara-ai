import Link from "@/components/link";
import { ConfirmDelete } from "@/components/confirm-delete";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { QUICK_ADD_MAX } from "@/lib/ai/parse";
import { currentDate, currentMonth, formatRupiah } from "@/lib/dates";
import { billState } from "@/lib/finance/installments";
import { CategoryAvatar, SearchIcon, TrashIcon } from "@/components/ui";
import { addTransaction, deleteTransaction, suggestCategory } from "./actions";
import { ManualForm } from "./manual-form";
import { QuickAdd } from "./quick-add";
import { ReceiptUpload } from "./receipt-upload";
import { UnpaidBills } from "./unpaid-bills";
import { payBill } from "../spending/actions";
import { INTL_TAG } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { tr, type T } from "@/lib/i18n/translate";

/** "2026-12-20" -> "Hari ini" / "Kemarin" / "Minggu, 20 Desember" */
function dayLabel(date: string, today: string, t: T, tag: string) {
  const d = Date.parse(`${date}T00:00:00Z`);
  const now = Date.parse(`${today}T00:00:00Z`);
  if (d === now) return t("Hari ini");
  if (d === now - 86_400_000) return t("Kemarin");
  return new Intl.DateTimeFormat(tag, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(d));
}

const FILTERS = [
  { id: "semua", label: tr("Semua") },
  { id: "keluar", label: tr("Pengeluaran") },
  { id: "masuk", label: tr("Pemasukan") },
  { id: "tagihan", label: tr("Tagihan") },
] as const;
const LIMIT = 100;

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ jenis?: string; q?: string }>;
}) {
  const { t, locale } = await getI18n();
  const { jenis, q } = await searchParams;
  const filter = FILTERS.find((f) => f.id === jenis)?.id ?? "semua";
  const term = (q ?? "").trim().slice(0, 60);
  const user = await requireUser();
  const db = getDb();
  const [categories, rows, bills] = await Promise.all([
    db.category.findMany({ where: { userId: user.id }, orderBy: { name: "asc" } }),
    db.transaction.findMany({
      where: {
        userId: user.id,
        ...(filter === "keluar" ? { type: "EXPENSE" as const } : {}),
        ...(filter === "masuk" ? { type: "INCOME" as const } : {}),
        ...(filter === "tagihan" ? { category: { name: "Tagihan" } } : {}),
        ...(term
          ? { OR: [{ note: { contains: term, mode: "insensitive" as const } }, { category: { name: { contains: term, mode: "insensitive" as const } } }] }
          : {}),
      },
      orderBy: { occurredAt: "desc" },
      take: LIMIT,
      include: { category: true },
    }),
    // Riwayat hanya berisi pembayaran, jadi tagihan yang belum dibayar diambil terpisah.
    filter === "tagihan"
      ? db.bill.findMany({
          where: { userId: user.id, ...(term ? { name: { contains: term, mode: "insensitive" as const } } : {}) },
          orderBy: [{ dueDay: "asc" }, { name: "asc" }],
        })
      : [],
  ]);
  // Tanggal dikelompokkan menurut WIB, sama dengan label "Hari ini".
  const txs = rows.map((t) => ({
    id: t.id,
    date: new Date(t.occurredAt.getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10),
    type: t.type,
    amount: t.amount,
    note: t.note,
    category: t.category?.name ?? tr("Tanpa kategori"),
    emoji: t.category?.emoji ?? null,
    color: t.category?.color ?? null,
  }));
  const filtered = filter !== "semua" || term !== "";
  const today = currentDate();
  const unpaid = bills
    .map((b) => ({ id: b.id, name: b.name, amount: b.amount, state: billState(b, currentMonth(), Number(today.slice(8))) }))
    .filter((b) => !b.state.paid);

  const groups: { date: string; items: typeof txs }[] = [];
  for (const t of txs) {
    const last = groups[groups.length - 1];
    if (last && last.date === t.date) last.items.push(t);
    else groups.push({ date: t.date, items: [t] });
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Tidak ditampilkan, hanya untuk pembaca layar. */}
      <h1 className="sr-only">{t("Transaksi")}</h1>

      <section aria-labelledby="catat" className="card flex flex-col gap-5 p-5 sm:p-6">
        <QuickAdd maxLength={QUICK_ADD_MAX} />

        <div id="struk" className="scroll-mt-24 border-t border-line pt-5">
          <ReceiptUpload />
        </div>

        <ManualForm
          categories={categories.map(({ id, name, kind }) => ({ id, name, kind }))}
          today={today}
          action={addTransaction}
          suggest={suggestCategory}
        />
      </section>

      <section aria-labelledby="riwayat" className="flex flex-col gap-2">
        <h2 id="riwayat" className="scroll-mt-24 font-display text-lg font-bold">
          {t("Riwayat")}
        </h2>
        <form action="/transactions" role="search" className="field">
          <SearchIcon width={20} height={20} />
          <input type="hidden" name="jenis" value={filter} />
          <input name="q" defaultValue={term} maxLength={60} autoComplete="off" aria-label={t("Cari transaksi")} placeholder={t("Cari catatan atau kategori")} className="input" style={{ borderRadius: 999 }} />
        </form>
        <nav aria-label={t("Jenis transaksi")} className="flex flex-wrap gap-2 pb-1">
          {FILTERS.map((f) => (
            <Link
              key={f.id}
              href={`/transactions?jenis=${f.id}${term ? `&q=${encodeURIComponent(term)}` : ""}#riwayat`}
              aria-current={filter === f.id ? "page" : undefined}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${filter === f.id ? "bg-accent text-accent-ink" : "bg-accent-soft text-accent"}`}
            >
              {t(f.label)}
            </Link>
          ))}
        </nav>
        {filtered && txs.length > 0 && (
          <p className="text-sm text-muted">
            {txs.length === LIMIT ? t("{count} transaksi terbaru yang cocok", { count: LIMIT }) : t("{count} transaksi cocok", { count: txs.length })}
          </p>
        )}
        <UnpaidBills bills={unpaid} t={t} payBill={payBill} />
        {unpaid.length > 0 && groups.length === 0 ? (
          <p className="px-1 pt-2 text-sm text-muted">{t("Belum ada pembayaran. Setelah kamu menekan Bayar, pembayarannya tercatat di sini.")}</p>
        ) : groups.length === 0 ? (
          <div className="card p-6 text-center">
            <p className="font-display font-bold">{filtered ? t("Tidak ada transaksi yang cocok") : t("Belum ada transaksi")}</p>
            <p className="mx-auto mt-1 max-w-sm text-muted">
              {filtered ? (
                <Link href="/transactions#riwayat" className="font-medium text-accent">
                  {t("Hapus filter")}
                </Link>
              ) : (
                t("Tulis satu kalimat di atas, misalnya “kopi 18 ribu”, untuk mulai.")
              )}
            </p>
          </div>
        ) : (
          groups.map((g) => (
            <div key={g.date}>
              <h3 className="px-1 pb-2 pt-4 text-sm font-bold text-muted">{dayLabel(g.date, today, t, INTL_TAG[locale])}</h3>
              <ul className="card divide-y divide-line px-4">
                {g.items.map((tx) => (
                  <li key={tx.id} className="flex items-center gap-3 py-3">
                    <CategoryAvatar name={tx.category} emoji={tx.emoji} color={tx.color} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{tx.note || t(tx.category)}</p>
                      <p className="text-sm text-muted">{t(tx.category)}</p>
                    </div>
                    <p className={`font-bold tabular-nums ${tx.type === "INCOME" ? "text-gain" : "text-over"}`}>
                      {tx.type === "INCOME" ? "+" : "−"}
                      {formatRupiah(tx.amount)}
                    </p>
                    <ConfirmDelete
                      action={deleteTransaction}
                      fields={{ id: tx.id }}
                      label={t("Hapus {title}", { title: tx.note || t(tx.category) })}
                      title={t("Hapus transaksi?")}
                      description={t("{title} ({amount}) dihapus dari catatanmu. Tindakan ini tidak bisa dibatalkan.", {
                        title: tx.note || t(tx.category),
                        amount: `${tx.type === "INCOME" ? "+" : "−"}${formatRupiah(tx.amount)}`,
                      })}
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition hover:bg-over-soft hover:text-over active:scale-90"
                    >
                      <TrashIcon width={18} height={18} />
                    </ConfirmDelete>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
