import { currentDate, currentMonth, wibDate } from "@/lib/dates";
import type { Db } from "@/lib/db";
import { tr, type T } from "@/lib/i18n/translate";
import { billItem } from "./installments";
import { shownSavings } from "./savings";
import { asMethod, fundLabel, METHOD_LABEL, METHODS } from "./sources";

// Isi Riwayat di halaman Transaksi. Dipakai halaman web dan aplikasi HP, jadi isi dan hasil carinya selalu sama.

export const HISTORY_FILTERS = [
  { id: "semua", label: tr("Semua") },
  { id: "keluar", label: tr("Pengeluaran") },
  { id: "masuk", label: tr("Pemasukan") },
  { id: "tagihan", label: tr("Tagihan") },
  { id: "tabungan", label: tr("Tabungan") },
] as const;
type HistoryFilter = (typeof HISTORY_FILTERS)[number]["id"];

/** Jumlah catatan terbaru yang ditampilkan. */
export const HISTORY_LIMIT = 100;

/** Rapikan saringan dan kata kunci dari alamat atau aplikasi HP. */
export function historyQuery(jenis: unknown, q: unknown): { filter: HistoryFilter; term: string } {
  return {
    filter: HISTORY_FILTERS.find((f) => f.id === jenis)?.id ?? "semua",
    term: (typeof q === "string" ? q : "").trim().slice(0, 60),
  };
}

export async function historyData(db: Db, userId: string, { filter, term }: ReturnType<typeof historyQuery>, t: T) {
  const contains = { contains: term, mode: "insensitive" as const };
  // "qris" atau "tunai" di kolom cari berarti cara bayarnya.
  const said = term.toLowerCase();
  const methods = METHODS.filter((m) => m === said || METHOD_LABEL[m].toLowerCase() === said || t(METHOD_LABEL[m]).toLowerCase() === said);
  // Kategori bawaan tampil dalam bahasa pengguna, jadi yang dicari juga nama yang terlihat.
  const categories = term ? await db.category.findMany({ where: { userId }, select: { id: true, name: true } }) : [];
  const categoryIds = categories.filter((c) => c.name.toLowerCase().includes(said) || t(c.name).toLowerCase().includes(said)).map((c) => c.id);
  const [rows, bills, savingRows] = await Promise.all([
    db.transaction.findMany({
      where: {
        userId,
        ...(filter === "keluar" ? { type: "EXPENSE" as const } : {}),
        ...(filter === "masuk" ? { type: "INCOME" as const } : {}),
        ...(filter === "tagihan" ? { category: { name: "Tagihan" } } : {}),
        ...(term
          ? {
              OR: [
                { note: contains },
                { categoryId: { in: categoryIds } },
                { account: { name: contains, kind: { not: "cash" } } },
                ...(methods.length > 0 ? [{ method: { in: methods } }] : []),
              ],
            }
          : {}),
      },
      orderBy: { occurredAt: "desc" },
      // Tabungan bukan transaksi: take 0 menghindari query yang sia-sia.
      take: filter === "tabungan" ? 0 : HISTORY_LIMIT,
      include: { category: true, account: { select: { id: true, name: true, kind: true, brand: true } } },
    }),
    // Riwayat hanya berisi pembayaran, jadi daftar tagihannya sendiri diambil terpisah.
    filter === "tagihan"
      ? db.bill.findMany({
          where: { userId, ...(term ? { name: contains } : {}) },
          orderBy: [{ dueDay: "asc" }, { name: "asc" }],
        })
      : [],
    filter === "tabungan"
      ? db.saving.findMany({
          where: { userId, ...(term ? { OR: [{ note: contains }, { goal: { name: contains } }] } : {}) },
          orderBy: { createdAt: "desc" },
          take: HISTORY_LIMIT,
          include: { goal: { select: { name: true } } },
        })
      : [],
  ]);

  const month = currentMonth();
  const day = Number(currentDate().slice(8));
  return {
    // Tanggal dikelompokkan menurut WIB, sama dengan label "Hari ini".
    transactions: rows.map((row) => ({
      id: row.id,
      date: wibDate(row.occurredAt),
      type: row.type,
      amount: row.amount,
      note: row.note,
      categoryId: row.categoryId,
      category: row.category?.name ?? tr("Tanpa kategori"),
      emoji: row.category?.emoji ?? null,
      kind: row.account.kind,
      brand: row.account.brand,
      fund: fundLabel(row.account, row.method, t),
      sourceId: row.account.kind === "cash" ? "" : row.account.id,
      sourceName: row.account.kind === "cash" ? "" : row.account.name,
      method: asMethod(row.method),
      /** Pembayaran tagihan: nama dan bulannya terhubung ke tagihannya. */
      paidBill: row.source === "bill",
    })),
    savings: shownSavings(savingRows).map((s) => {
      const kind = s.used ? t("Dipakai") : s.amount > 0 ? t("Setoran") : t("Penarikan");
      const how = s.moved ? (s.amount > 0 ? t("Dari tabungan umum") : t("Kembali ke tabungan umum")) : kind;
      return {
        id: s.id,
        date: wibDate(s.createdAt),
        title: s.note || s.goal?.name || kind,
        detail: s.goal && s.note ? `${s.goal.name}, ${how.toLowerCase()}` : s.goal || s.note ? how : t("Tabungan"),
        amount: Math.abs(s.amount),
        income: s.amount > 0,
        moved: s.moved,
      };
    }),
    // Yang belum dibayar lebih dulu.
    bills: bills.map((b) => billItem(b, month, day)).sort((a, b) => Number(a.paid) - Number(b.paid)),
  };
}

/** Saldo tabungan: semua setoran dikurangi semua penarikan. */
export async function savingBalance(db: Db, userId: string) {
  return (await db.saving.aggregate({ where: { userId }, _sum: { amount: true } }))._sum.amount ?? 0;
}
