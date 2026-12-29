import type { Db } from "@/lib/db";
import { monthOverview } from "./overview";
import { budgetAlerts, listSources } from "./queries";
import { upcomingBills } from "./reminders";

export type HomeData = Awaited<ReturnType<typeof homeData>>;

/** Semua isi Beranda. Dipakai halaman web dan aplikasi HP, jadi angkanya selalu sama. */
export async function homeData(db: Db, userId: string) {
  const [overview, categories, pref, sources] = await Promise.all([
    monthOverview(db, userId),
    db.category.findMany({ where: { userId, kind: "EXPENSE" }, select: { name: true, emoji: true } }),
    db.reminderPref.findUnique({ where: { userId }, select: { budgetAlerts: true } }),
    listSources(db, userId),
  ]);
  const { budgets, facts } = overview;

  return {
    month: overview.month,
    // Pengeluaran 7 hari terakhir, hari ini di urutan akhir.
    days: overview.days,
    // Tagihan yang sudah dibayar bulan ini.
    bills: overview.billsPaid,
    facts,
    goals: overview.goals.items,
    budgetLimit: budgets.reduce((s, b) => s + b.limit, 0),
    budgetSpent: budgets.reduce((s, b) => s + b.spent, 0),
    // Tagihan dan cicilan yang sudah terlambat atau jatuh tempo dalam 7 hari.
    reminders: upcomingBills(overview.bills),
    sources,
    // Kategori yang hampir atau sudah melewati budgetnya. Tanpa baris pengaturan, peringatannya menyala (bawaan).
    budgetAlerts: pref?.budgetAlerts === false ? [] : budgetAlerts(budgets).map((a) => ({ ...a, emoji: categories.find((c) => c.name === a.category)?.emoji ?? null })),
  };
}
