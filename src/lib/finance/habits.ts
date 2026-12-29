import { monthRange, shiftMonth, wibMonth } from "@/lib/dates";
import type { Db } from "@/lib/db";

/** Bulan sebelum bulan berjalan yang dirata-rata. */
const MONTHS = 3;

/** Rata-rata hanya perkiraan, jadi dibulatkan ke ribuan. */
const share = (total: number, months: number) => (months > 0 ? Math.round(total / months / 1000) * 1000 : 0);
const average = (list: number[]) =>
  share(
    list.reduce((a, b) => a + b, 0),
    list.length,
  );

/**
 * Kebiasaan bulanan dari tiga bulan terakhir yang sudah lengkap, sebagai dasar usulan budget dan saran AI.
 * Bulan sebelum pengguna mulai mencatat tidak ikut dirata-rata, jadi angkanya tidak terlihat terlalu kecil.
 */
export async function monthlyHabits(db: Db, userId: string, month: string) {
  const rows = await db.transaction.findMany({
    where: { userId, occurredAt: { gte: monthRange(shiftMonth(month, -MONTHS)).start, lt: monthRange(month).start } },
    select: { type: true, amount: true, occurredAt: true, category: { select: { name: true } } },
  });
  const perMonth = new Map<string, { income: number; expense: number }>();
  const byCategory = new Map<string, number>();
  for (const row of rows) {
    const key = wibMonth(row.occurredAt);
    const total = perMonth.get(key) ?? { income: 0, expense: 0 };
    total[row.type === "INCOME" ? "income" : "expense"] += row.amount;
    perMonth.set(key, total);
    if (row.type === "INCOME") continue;
    const name = row.category?.name ?? "Tanpa kategori";
    byCategory.set(name, (byCategory.get(name) ?? 0) + row.amount);
  }
  const months = [...perMonth].map(([m, total]) => ({ month: m, ...total })).sort((a, b) => a.month.localeCompare(b.month));
  return {
    months,
    income: average(months.map((m) => m.income).filter((n) => n > 0)),
    expense: average(months.map((m) => m.expense)),
    /** Rata-rata pengeluaran per bulan menurut nama kategori. */
    byCategory: new Map([...byCategory].map(([name, total]) => [name, share(total, months.length)])),
  };
}
