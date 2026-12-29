import { currentMonth, isMonth, monthRange, shiftMonth, toWib, wibMonth } from "@/lib/dates";
import type { Db } from "@/lib/db";
import { tr, type T } from "@/lib/i18n/translate";
import { goalsStatus } from "./goals";
import { billItem } from "./installments";
import { shortMonth } from "./pace";
import { budgetStatus, monthTotals, spendingByCategory } from "./queries";
import { shownSavings } from "./savings";
import { fundLabel } from "./sources";
import { weekBuckets } from "./summary";

// Isi halaman Statistik. Dipakai halaman web dan aplikasi HP, jadi angkanya selalu sama.

const STAT_TABS = ["keluar", "masuk", "tagihan", "tabungan"] as const;
export type StatTab = (typeof STAT_TABS)[number];

/** Rapikan pilihan tab dan bulan dari alamat atau aplikasi HP. */
export function statisticsQuery(tab: unknown, bulan: unknown): { tab: StatTab; month: string } {
  return {
    tab: STAT_TABS.find((id) => id === tab) ?? "keluar",
    month: typeof bulan === "string" && isMonth(bulan) ? bulan : currentMonth(),
  };
}

export async function statisticsData(db: Db, userId: string, { tab, month }: ReturnType<typeof statisticsQuery>, t: T, tag: string) {
  const now = currentMonth();
  const { start, end } = monthRange(month);
  const savingsTab = tab === "tabungan";

  const spending = tab === "keluar" ? spendingByCategory(db, userId, month) : null;
  const [totals, rows, byCategory, budgets, savingRows, savingBalance, savingWindow, bills, goals] = await Promise.all([
    monthTotals(db, userId, month),
    db.transaction.findMany({
      where: {
        userId,
        occurredAt: { gte: start, lt: end },
        type: tab === "masuk" ? "INCOME" : "EXPENSE",
        ...(tab === "tagihan" ? { category: { name: "Tagihan" } } : {}),
      },
      // Tab tabungan tidak memakai transaksi: take 0 menghindari query yang sia-sia.
      take: savingsTab ? 0 : undefined,
      orderBy: { occurredAt: "desc" },
      include: { category: true, account: { select: { name: true, kind: true, brand: true } } },
    }),
    spending ?? [],
    spending ? budgetStatus(db, userId, month, spending) : [],
    db.saving.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: savingsTab ? 100 : 0, include: { goal: { select: { name: true } } } }),
    savingsTab ? db.saving.aggregate({ where: { userId }, _sum: { amount: true } }) : null,
    db.saving.findMany({
      where: {
        userId,
        // Dana target yang sudah dipakai bukan penarikan.
        used: false,
        createdAt: { gte: savingsTab ? monthRange(shiftMonth(month, -5)).start : end, lt: end },
      },
      select: { amount: true, createdAt: true },
    }),
    tab === "tagihan" && month === now
      ? db.bill.findMany({ where: { userId }, orderBy: [{ dueDay: "asc" }, { name: "asc" }] })
      : [],
    savingsTab ? goalsStatus(db, userId) : null,
  ]);

  const limitOf = new Map(budgets.map((b) => [b.category, b.limit]));
  const emojiOf = new Map(rows.map((r) => [r.category?.name, r.category?.emoji]));

  // Tabungan: selisih setoran dan penarikan per bulan, enam bulan terakhir.
  const months = Array.from({ length: 6 }, (_, i) => shiftMonth(month, i - 5));
  const perMonth = new Map(months.map((m) => [m, 0]));
  for (const s of savingWindow) {
    const key = wibMonth(s.createdAt);
    if (perMonth.has(key)) perMonth.set(key, (perMonth.get(key) ?? 0) + s.amount);
  }

  // Tagihan rutin: hanya untuk bulan berjalan, karena yang disimpan adalah bulan terakhir yang dibayar.
  const today = toWib(new Date()).getUTCDate();
  const billItems = bills.map((b) => billItem(b, now, today));
  const unpaid = billItems.filter((b) => !b.paid && !b.later).reduce((s, b) => s + b.amount, 0);

  return {
    tab,
    month,
    currentMonth: now,
    total: savingsTab ? (savingBalance?._sum.amount ?? 0) : rows.reduce((s, row) => s + row.amount, 0),
    // Kartu kuning: isinya berbeda tiap tab (sisa bulan ini, belum dibayar, ditabung bulan ini).
    second: savingsTab
      ? { label: t("Bulan ini"), value: perMonth.get(month) ?? 0 }
      : tab === "tagihan" && month === now
        ? { label: t("Belum dibayar"), value: unpaid }
        : { label: t("Sisa bulan ini"), value: totals.net },
    bars: savingsTab
      ? months.map((mo) => ({ label: shortMonth(mo, tag), total: perMonth.get(mo) ?? 0 }))
      : weekBuckets(rows.map((row) => ({ at: row.occurredAt, amount: row.amount })), month),
    categories: byCategory.map((c) => ({ name: c.category, emoji: emojiOf.get(c.category), spent: c.total, limit: limitOf.get(c.category) })),
    items: savingsTab
      ? shownSavings(savingRows).map((s) => ({
          id: s.id,
          title: s.note || s.goal?.name || (s.amount > 0 ? t("Setoran tabungan") : t("Penarikan tabungan")),
          category: "Tabungan",
          emoji: null,
          at: s.createdAt,
          amount: Math.abs(s.amount),
          income: s.amount > 0,
          fund: undefined,
        }))
      : rows.map((row) => ({
          id: row.id,
          title: row.note || t(row.category?.name ?? tr("Tanpa kategori")),
          category: row.category?.name ?? "Tanpa kategori",
          emoji: row.category?.emoji ?? null,
          at: row.occurredAt,
          amount: row.amount,
          income: row.type === "INCOME",
          fund: { label: fundLabel(row.account, row.method, t), method: row.method, kind: row.account.kind, brand: row.account.brand },
        })),
    /** Target yang berjalan, hanya di tab Tabungan. */
    goals: goals?.items.filter((g) => g.state !== "finished"),
    /** Hanya di tab Tagihan bulan berjalan. */
    bills: tab === "tagihan" && month === now ? billItems : undefined,
  };
}
