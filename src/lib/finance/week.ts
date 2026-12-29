import { currentDate, dateRange, shiftDate, wibDate } from "@/lib/dates";
import type { Db } from "@/lib/db";

// Tujuh hari terakhir dan tujuh hari sebelumnya, sebagai dasar Cek Finansial mingguan.

export const WEEK_DAYS = 7;
/** Di bawah ini catatannya terlalu sedikit untuk disimpulkan. */
export const MIN_TRANSACTIONS = 5;

export type WeekFacts = Awaited<ReturnType<typeof weekFacts>>;

/** Hari Senin di minggu tanggal itu (YYYY-MM-DD). */
export const mondayOf = (date: string) => shiftDate(date, -((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7));

export async function weekFacts(db: Db, userId: string, to = currentDate()) {
  const from = shiftDate(to, 1 - WEEK_DAYS);
  const { start, end } = dateRange(shiftDate(from, -WEEK_DAYS), to);
  const rows = await db.transaction.findMany({
    where: { userId, occurredAt: { gte: start, lt: end } },
    orderBy: { amount: "desc" },
    select: { type: true, amount: true, note: true, occurredAt: true, category: { select: { name: true, emoji: true } } },
  });
  const days = new Map(Array.from({ length: WEEK_DAYS }, (_, i) => [shiftDate(from, i), 0]));
  const categories = new Map<string, { category: string; emoji: string | null; total: number; previous: number }>();
  const biggest: { note: string; category: string; amount: number; date: string }[] = [];
  const total = { count: 0, income: 0, expense: 0, previous: 0 };
  for (const row of rows) {
    const date = wibDate(row.occurredAt);
    const recent = date >= from;
    if (recent) total.count++;
    if (row.type === "INCOME") {
      if (recent) total.income += row.amount;
      continue;
    }
    const name = row.category?.name ?? "Tanpa kategori";
    const category = categories.get(name) ?? { category: name, emoji: row.category?.emoji ?? null, total: 0, previous: 0 };
    category[recent ? "total" : "previous"] += row.amount;
    categories.set(name, category);
    if (!recent) {
      total.previous += row.amount;
      continue;
    }
    total.expense += row.amount;
    days.set(date, (days.get(date) ?? 0) + row.amount);
    if (biggest.length < 5) biggest.push({ note: row.note, category: name, amount: row.amount, date });
  }
  return {
    from,
    to,
    ...total,
    days: [...days].map(([date, amount]) => ({ date, total: amount })),
    categories: [...categories.values()].filter((c) => c.total > 0).sort((a, b) => b.total - a.total),
    /** Kategori yang minggu lalu ada pengeluarannya tetapi minggu ini tidak. */
    stopped: [...categories.values()].filter((c) => c.total === 0).map((c) => ({ category: c.category, previous: c.previous })),
    biggest,
  };
}
