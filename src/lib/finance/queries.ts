import { getDb } from "@/lib/db";
import { tr } from "@/lib/i18n/translate";
import { currentMonth, monthRange, shiftMonth } from "@/lib/dates";
import { installmentInfo, startsNextMonth } from "./installments";

type Db = ReturnType<typeof getDb>;

// SEMUA fungsi di sini menerima userId dan menyaring dengannya.
// Angka selalu dihitung di sini (SQL), bukan oleh LLM.

// Nama bawaan disimpan dalam bahasa Indonesia di database; tr() menandainya agar terjemahannya tersedia saat ditampilkan.
export const DEFAULT_EXPENSE = [tr("Makan"), tr("Transport"), tr("Belanja"), tr("Tagihan"), tr("Hiburan"), tr("Kesehatan"), tr("Pendidikan"), tr("Lainnya")];
export const DEFAULT_INCOME = [tr("Gaji"), tr("Freelance"), tr("Lainnya (masuk)")];

/** Kategori bawaan tidak bisa diubah atau dihapus; selain itu adalah kategori kustom buatan pengguna. */
export const isDefaultCategory = (name: string) => ([...DEFAULT_EXPENSE, ...DEFAULT_INCOME] as string[]).includes(name);

export async function ensureDefaults(db: Db, userId: string) {
  const count = await db.account.count({ where: { userId } });
  if (count > 0) return;
  await db.account.create({ data: { userId, name: "Dompet" } });
  await db.category.createMany({
    data: [
      ...DEFAULT_EXPENSE.map((name) => ({ userId, name, kind: "EXPENSE" as const })),
      ...DEFAULT_INCOME.map((name) => ({ userId, name, kind: "INCOME" as const })),
    ],
    skipDuplicates: true,
  });
}

export async function monthTotals(db: Db, userId: string, month: string) {
  const { start, end } = monthRange(month);
  const rows = await db.transaction.groupBy({
    by: ["type"],
    where: { userId, occurredAt: { gte: start, lt: end } },
    _sum: { amount: true },
  });
  const income = rows.find((r) => r.type === "INCOME")?._sum.amount ?? 0;
  const expense = rows.find((r) => r.type === "EXPENSE")?._sum.amount ?? 0;
  return { month, income, expense, net: income - expense };
}

export async function spendingByCategory(db: Db, userId: string, month: string) {
  const { start, end } = monthRange(month);
  const [rows, cats] = await Promise.all([
    db.transaction.groupBy({
      by: ["categoryId"],
      where: { userId, type: "EXPENSE", occurredAt: { gte: start, lt: end } },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    db.category.findMany({ where: { userId } }),
  ]);
  const name = new Map(cats.map((c) => [c.id, c.name]));
  return rows
    .map((r) => ({
      category: r.categoryId ? (name.get(r.categoryId) ?? "Tanpa kategori") : "Tanpa kategori",
      total: r._sum.amount ?? 0,
      count: r._count._all,
    }))
    .sort((a, b) => b.total - a.total);
}

export async function budgetStatus(db: Db, userId: string, month: string) {
  const [budgets, spent] = await Promise.all([
    db.budget.findMany({ where: { userId, month }, include: { category: true } }),
    spendingByCategory(db, userId, month),
  ]);
  const spentBy = new Map(spent.map((s) => [s.category, s.total]));
  return budgets.map((b) => {
    const used = spentBy.get(b.category.name) ?? 0;
    return {
      category: b.category.name,
      limit: b.limit,
      spent: used,
      remaining: b.limit - used,
      percentUsed: b.limit > 0 ? Math.round((used / b.limit) * 100) : 0,
    };
  });
}

/** Kategori yang sudah memakai sedikitnya ALERT_AT_PERCENT dari budgetnya (termasuk yang terlampaui), terparah dulu. */
export const ALERT_AT_PERCENT = 80;

export type BudgetAlert = { category: string; limit: number; spent: number; percent: number };

export function budgetAlerts(status: Awaited<ReturnType<typeof budgetStatus>>): BudgetAlert[] {
  return status
    .filter((b) => b.limit > 0 && b.percentUsed >= ALERT_AT_PERCENT)
    .map((b) => ({ category: b.category, limit: b.limit, spent: b.spent, percent: b.percentUsed }))
    .sort((a, b) => b.percent - a.percent);
}

export async function monthlyTrend(db: Db, userId: string, endMonth: string, months = 6) {
  const list = Array.from({ length: months }, (_, i) => shiftMonth(endMonth, i - (months - 1)));
  return Promise.all(list.map((m) => monthTotals(db, userId, m)));
}

export async function compareMonths(db: Db, userId: string, a: string, b: string) {
  const [catsA, catsB, totA, totB] = await Promise.all([
    spendingByCategory(db, userId, a),
    spendingByCategory(db, userId, b),
    monthTotals(db, userId, a),
    monthTotals(db, userId, b),
  ]);
  const names = new Set([...catsA.map((c) => c.category), ...catsB.map((c) => c.category)]);
  const byCategory = [...names].map((category) => {
    const x = catsA.find((c) => c.category === category)?.total ?? 0;
    const y = catsB.find((c) => c.category === category)?.total ?? 0;
    return {
      category,
      [a]: x,
      [b]: y,
      diff: y - x,
      percentChange: x > 0 ? Math.round(((y - x) / x) * 100) : null,
    };
  });
  byCategory.sort((p, q) => Math.abs(q.diff) - Math.abs(p.diff));
  return { totals: { [a]: totA, [b]: totB }, byCategory };
}

/** Tabungan yang disetor user sendiri. BUKAN selisih pemasukan dan pengeluaran. */
export async function savingsSummary(db: Db, userId: string, month: string) {
  const { start, end } = monthRange(month);
  const [total, inMonth, recent] = await Promise.all([
    db.saving.aggregate({ where: { userId }, _sum: { amount: true } }),
    db.saving.aggregate({ where: { userId, createdAt: { gte: start, lt: end } }, _sum: { amount: true } }),
    db.saving.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 5 }),
  ]);
  return {
    month,
    balance: total._sum.amount ?? 0,
    net_deposits_in_month: inMonth._sum.amount ?? 0,
    recent: recent.map((s) => ({ date: s.createdAt.toISOString().slice(0, 10), amount: s.amount, note: s.note })),
  };
}

/** Tagihan rutin dan status bayarnya untuk bulan berjalan. */
export async function billsStatus(db: Db, userId: string) {
  const month = currentMonth();
  const bills = await db.bill.findMany({ where: { userId }, orderBy: [{ dueDay: "asc" }, { name: "asc" }] });
  const items = bills.map((b) => {
    const plan = installmentInfo(b, month);
    return {
      name: b.name,
      amount: b.amount,
      due_day: b.dueDay,
      // Cicilan yang sudah selesai tidak ditagih lagi.
      paid: plan?.completed || b.paidMonth === month,
      // Baru dibuat setelah jatuh temponya lewat: belum ada yang harus dibayar bulan ini.
      ...(startsNextMonth(b, month) ? { first_due_month: shiftMonth(month, 1) } : {}),
      ...(plan
        ? {
            installment: {
              paid_count: plan.paidCount,
              total_months: plan.total,
              remaining_months: plan.remainingMonths,
              remaining_total: plan.remainingAmount,
              last_installment_month: plan.finishMonth,
              completed: plan.completed,
            },
          }
        : {}),
    };
  });
  return {
    month,
    bills: items,
    unpaid_total: items.filter((b) => !b.paid && !b.first_due_month).reduce((s, b) => s + b.amount, 0),
    installments_remaining_total: items.reduce((s, b) => s + (b.installment?.remaining_total ?? 0), 0),
  };
}

export async function recentTransactions(
  db: Db,
  userId: string,
  limit = 20,
  categoryName?: string,
) {
  const rows = await db.transaction.findMany({
    where: { userId, ...(categoryName ? { category: { name: categoryName } } : {}) },
    orderBy: { occurredAt: "desc" },
    take: Math.min(Math.max(limit, 1), 100),
    include: { category: true, account: true },
  });
  return rows.map((t) => ({
    id: t.id,
    date: t.occurredAt.toISOString().slice(0, 10),
    type: t.type,
    amount: t.amount,
    note: t.note,
    category: t.category?.name ?? "Tanpa kategori",
    account: t.account.name,
  }));
}
