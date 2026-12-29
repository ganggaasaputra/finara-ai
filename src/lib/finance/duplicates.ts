import { dateRange, shiftDate, wibDate } from "@/lib/dates";
import type { Db } from "@/lib/db";

type Entry = { type: "EXPENSE" | "INCOME"; amount: number; date: string };

/**
 * Catatan yang sudah ada untuk tiap baris baru: jenis dan nominalnya sama, tanggalnya sama atau selisih sehari, karena
 * bank kadang membukukannya besoknya. Satu catatan hanya dipasangkan sekali, jadi dua kopi seharga sama tetap dihitung dua.
 */
export async function findRecorded(db: Db, userId: string, rows: Entry[]) {
  if (rows.length === 0) return [];
  const dates = rows.map((r) => r.date).sort();
  const { start, end } = dateRange(shiftDate(dates[0], -1), shiftDate(dates[dates.length - 1], 1));
  const existing = await db.transaction.findMany({
    where: { userId, occurredAt: { gte: start, lt: end }, amount: { in: [...new Set(rows.map((r) => r.amount))] } },
    select: { id: true, type: true, amount: true, note: true, occurredAt: true, category: { select: { name: true } } },
  });
  const free = new Map(existing.map((e) => [e.id, { ...e, date: wibDate(e.occurredAt) }]));
  const matches: ((typeof existing)[number] | null)[] = rows.map(() => null);
  // Yang tanggalnya persis sama didahulukan, supaya tidak direbut baris di hari sebelahnya.
  for (const shifts of [[0], [-1, 1]]) {
    rows.forEach((row, i) => {
      if (matches[i]) return;
      const days = shifts.map((n) => shiftDate(row.date, n));
      const hit = [...free.values()].find((e) => e.type === row.type && e.amount === row.amount && days.includes(e.date));
      if (!hit) return;
      matches[i] = hit;
      free.delete(hit.id);
    });
  }
  return matches;
}
