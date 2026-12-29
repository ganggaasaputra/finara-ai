import { currentDate, currentMonth, monthRange, shiftMonth, wibDate } from "@/lib/dates";
import type { Db } from "@/lib/db";
import type { T } from "@/lib/i18n/translate";
import { loadExportRows } from "./export";
import { goalItem } from "./goal-plan";
import { billItem } from "./installments";
import { budgetStatus, monthlyTrend } from "./queries";
import { cashFlowScore } from "./score";

// Isi Laporan Keuangan satu bulan. Semua angkanya dari catatan pengguna, tanpa AI.

const NO_CATEGORY = "Tanpa kategori";
const sum = (rows: { amount: number }[]) => rows.reduce((total, r) => total + r.amount, 0);

/** `date` null bila tanggal bayarnya tidak tercatat. */
type PaidBill = { id: string; name: string; amount: number; date: string | null };

export async function monthlyReport(db: Db, userId: string, month: string, t: T) {
  const now = currentMonth();
  const today = Number(currentDate().slice(8));
  const current = month === now;
  const { start, end } = monthRange(month);
  const days = Math.round((end.getTime() - start.getTime()) / 86_400_000);
  const previous = shiftMonth(month, -1);

  const [rows, earlier, trend, budgets, bills, savings, goals, score] = await Promise.all([
    loadExportRows(db, userId, t, month),
    db.transaction.findMany({
      where: { userId, occurredAt: { gte: monthRange(previous).start, lt: start } },
      select: { type: true, amount: true, occurredAt: true, category: { select: { name: true } } },
    }),
    monthlyTrend(db, userId, month),
    budgetStatus(db, userId, month),
    // Status bayar hanya disimpan untuk bulan berjalan. Bulan lain memakai catatan pembayarannya.
    current ? db.bill.findMany({ where: { userId }, orderBy: [{ dueDay: "asc" }, { name: "asc" }] }) : [],
    db.saving.findMany({ where: { userId, createdAt: { lt: end } }, select: { amount: true, createdAt: true, goalId: true, used: true } }),
    db.goal.findMany({ where: { userId, createdAt: { lt: end }, OR: [{ finishedAt: null }, { finishedAt: { gte: start } }] }, orderBy: { createdAt: "asc" } }),
    current ? cashFlowScore(db, userId) : null,
  ]);

  const incomes = rows.filter((r) => r.type === "INCOME");
  const expenses = rows.filter((r) => r.type === "EXPENSE");
  const income = sum(incomes);
  const expense = sum(expenses);

  // Bulan yang belum selesai dibandingkan dengan bulan lalu sampai tanggal yang sama, supaya tidak selalu tampak hemat.
  const before = earlier.filter((r) => !current || Number(wibDate(r.occurredAt).slice(8)) <= today);
  const spentBefore = new Map<string, number>();
  for (const r of before) {
    const name = r.category?.name ?? NO_CATEGORY;
    if (r.type === "EXPENSE") spentBefore.set(name, (spentBefore.get(name) ?? 0) + r.amount);
  }

  const categories = new Map<string, { name: string; emoji: string | null; amount: number }>();
  for (const r of expenses) {
    const entry = categories.get(r.category) ?? { name: r.category, emoji: r.emoji, amount: 0 };
    entry.amount += r.amount;
    categories.set(r.category, entry);
  }
  // Budget yang belum terpakai tetap tampil, karena itu juga hasil yang perlu dilaporkan.
  const limits = new Map(budgets.map((b) => [b.category, b.limit]));
  for (const { category } of budgets) if (!categories.has(category)) categories.set(category, { name: category, emoji: null, amount: 0 });

  const inMonth = savings.filter((s) => s.createdAt >= start);
  const goalRows = goals.map((g) => {
    const own = savings.filter((s) => s.goalId === g.id);
    const added = own.filter((s) => s.createdAt >= start && s.createdAt.getTime() !== g.createdAt.getTime());
    // Target yang baru selesai sesudah bulan ini tetap dilaporkan sebagai target berjalan.
    const finishedAt = g.finishedAt && g.finishedAt < end ? g.finishedAt : null;
    return goalItem({ ...g, finishedAt }, sum(own), sum(added), month);
  });

  const paid = expenses.filter((r) => r.bill).map(({ id, note, amount, date }): PaidBill => ({ id, name: note, amount, date }));
  const billItems = bills.map((b) => billItem(b, now, today));

  return {
    month,
    current,
    rows,
    income,
    expense,
    net: income - expense,
    /** null bila bulan lalu belum ada catatannya. `until` = bulan lalu dihitung sampai tanggal ini saja. */
    before: before.length > 0 ? { income: sum(before.filter((r) => r.type === "INCOME")), expense: sum(before.filter((r) => r.type === "EXPENSE")), until: current && today < days ? today : null } : null,
    perDay: Math.round(expense / (current ? today : days)),
    largest: expenses.reduce<(typeof expenses)[number] | null>((max, r) => (max && max.amount >= r.amount ? max : r), null),
    trend: trend.map(({ month: m, income: a, expense: b }) => ({ month: m, income: a, expense: b })),
    categories: [...categories.values()]
      .sort((a, b) => b.amount - a.amount)
      .map((c) => ({ ...c, limit: limits.get(c.name) ?? null, before: spentBefore.get(c.name) ?? 0 })),
    bills: {
      // Tagihan bisa juga lunas tanpa catatan pembayaran di bulan ini, misalnya setelah catatannya dihapus.
      paid: [...paid, ...billItems.filter((b) => b.paid && !paid.some((p) => p.name === b.name)).map(({ id, name, amount }): PaidBill => ({ id, name, amount, date: null }))],
      unpaid: billItems.filter((b) => !b.paid && !b.later),
    },
    savings: { balance: sum(savings), added: sum(inMonth.filter((s) => !s.used)), goals: goalRows },
    score: score?.ready ? score : null,
  };
}

export type MonthlyReport = Awaited<ReturnType<typeof monthlyReport>>;
