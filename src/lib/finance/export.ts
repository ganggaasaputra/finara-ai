import { getDb } from "@/lib/db";
import { monthRange } from "@/lib/dates";
import { tr, type T } from "@/lib/i18n/translate";

type Db = ReturnType<typeof getDb>;

// Pengambilan dan pemformatan data untuk ekspor CSV, laporan cetak, dan backup.
// Semua query menyaring userId karena Prisma melewati RLS.

export type ExportRow = {
  id: string;
  /** Tanggal transaksi dalam WIB, YYYY-MM-DD. */
  date: string;
  type: "EXPENSE" | "INCOME";
  category: string;
  amount: number;
  note: string;
  account: string;
};

const wibDate = (d: Date) => new Date(d.getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10);

/** Transaksi milik satu pengguna, terbaru dulu. Tanpa `month`, semuanya. */
export async function loadExportRows(db: Db, userId: string, month?: string): Promise<ExportRow[]> {
  const range = month ? monthRange(month) : null;
  const rows = await db.transaction.findMany({
    where: { userId, ...(range ? { occurredAt: { gte: range.start, lt: range.end } } : {}) },
    orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
    include: { category: { select: { name: true } }, account: { select: { name: true } } },
  });
  return rows.map((r) => ({
    id: r.id,
    date: wibDate(r.occurredAt),
    type: r.type,
    category: r.category?.name ?? tr("Tanpa kategori"),
    amount: r.amount,
    note: r.note,
    account: r.account.name,
  }));
}

/**
 * Satu sel CSV. Sel teks yang diawali = + - @ diberi tanda kutip tunggal di depan supaya Excel atau Sheets
 * tidak menjalankannya sebagai rumus (catatan transaksi bisa berisi teks hasil scan struk).
 */
export function csvCell(value: string | number, sep: string): string {
  let s = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return s.includes(sep) || /["\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV transaksi. Titik koma untuk bahasa Indonesia (pengaturan Excel di Indonesia), koma untuk English. */
export function buildTransactionsCsv(rows: ExportRow[], t: T, sep: ";" | ","): string {
  const header = [t("Tanggal"), t("Jenis"), t("Kategori"), t("Jumlah (Rp)"), t("Catatan"), t("Akun")];
  const lines = [header.map((h) => csvCell(h, sep)).join(sep)];
  for (const r of rows) {
    lines.push(
      [r.date, r.type === "INCOME" ? t("Pemasukan") : t("Pengeluaran"), t(r.category), r.amount, r.note, r.account]
        .map((v) => csvCell(v, sep))
        .join(sep),
    );
  }
  // BOM supaya Excel membaca UTF-8 dengan benar.
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

/**
 * Isi file backup (JSON). Hanya data keuangan: akun, kategori, transaksi, budget, tabungan, dan tagihan.
 * Data diri, PIN, kartu, dan riwayat chat sengaja tidak ikut.
 */
export async function buildBackupJson(db: Db, userId: string): Promise<string> {
  const [accounts, categories, transactions, budgets, savings, bills] = await Promise.all([
    db.account.findMany({ where: { userId }, select: { id: true, name: true, createdAt: true } }),
    db.category.findMany({ where: { userId }, select: { id: true, name: true, kind: true, emoji: true, color: true } }),
    db.transaction.findMany({
      where: { userId },
      orderBy: { occurredAt: "asc" },
      select: { id: true, accountId: true, categoryId: true, type: true, amount: true, note: true, occurredAt: true, source: true },
    }),
    db.budget.findMany({ where: { userId }, select: { id: true, categoryId: true, month: true, limit: true } }),
    db.saving.findMany({ where: { userId }, select: { id: true, amount: true, note: true, createdAt: true } }),
    db.bill.findMany({
      where: { userId },
      select: { id: true, name: true, amount: true, dueDay: true, paidMonth: true, totalMonths: true, paidCount: true },
    }),
  ]);
  return JSON.stringify({
    app: "Finara AI",
    version: 1,
    exportedAt: new Date().toISOString(),
    accounts,
    categories,
    transactions,
    budgets,
    savings,
    bills,
  });
}
