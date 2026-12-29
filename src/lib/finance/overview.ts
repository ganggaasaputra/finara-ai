import { currentDate, dateRange, monthRange, shiftDate, shiftMonth, wibDate } from "@/lib/dates";
import type { Db } from "@/lib/db";
import { goalsStatus } from "./goals";
import type { MonthFacts } from "./insight";
import { billItem } from "./installments";
import { monthProgress } from "./pace";
import { budgetStatus, dailySpending, monthTotals, savingsSummary, spendingByCategory } from "./queries";

const BILLS = "Tagihan";
/** Jumlah hari untuk mencari pengeluaran harian yang biasa. Ganjil, supaya ada nilai tengahnya. */
const USUAL_DAYS = 15;

/** Semua angka bulan berjalan untuk Beranda. Chat yang masih kosong memakainya juga untuk memilih contoh pertanyaan. */
export async function monthOverview(db: Db, userId: string) {
  const { month, daysLeft } = monthProgress();
  const today = currentDate();
  const day = Number(today.slice(8));
  const spending = spendingByCategory(db, userId, month);
  const [totals, byCategory, budgets, bills, savings, days, habits, goals] = await Promise.all([
    monthTotals(db, userId, month),
    spending,
    budgetStatus(db, userId, month, spending),
    db.bill.findMany({ where: { userId } }),
    savingsSummary(db, userId, month),
    dailySpending(db, userId, shiftDate(today, -6), today),
    spendingHabits(db, userId, month, today),
    goalsStatus(db, userId, month),
  ]);
  const facts: MonthFacts = {
    day,
    daysLeft,
    income: totals.income,
    expense: totals.expense,
    unpaid: bills
      .map((b) => billItem(b, month, day))
      .filter((b) => !b.paid && !b.later)
      .reduce((sum, b) => sum + b.amount, 0),
    budgets,
    savings: { balance: savings.balance, addedThisMonth: savings.net_deposits_in_month },
    goals: goals.items.filter((g) => g.dueNow > 0).map(({ id, name, dueNow }) => ({ id, name, dueNow })),
    daily: byCategory.filter((c) => c.category !== BILLS),
    ...habits,
  };
  return { month, daysLeft, days, budgets, bills, facts, goals, billsPaid: byCategory.find((c) => c.category === BILLS)?.total ?? 0 };
}

/** Kebiasaan belanja sejak awal bulan lalu, sebagai pembanding bulan ini. */
async function spendingHabits(db: Db, userId: string, month: string, today: string): Promise<Pick<MonthFacts, "usualPerDay" | "quietDays" | "lastMonth">> {
  const before = shiftMonth(month, -1);
  const rows = await db.transaction.findMany({
    where: { userId, occurredAt: { gte: monthRange(before).start, lt: dateRange(today, today).end } },
    select: { type: true, amount: true, occurredAt: true, category: { select: { name: true } } },
  });

  const sameDate = `${before}-${today.slice(8)}`;
  const perDay = new Map<string, number>();
  const dailySoFar = new Map<string, number>();
  const add = (map: Map<string, number>, key: string, amount: number) => map.set(key, (map.get(key) ?? 0) + amount);
  let expense = 0;
  let incomeSoFar = 0;
  let lastExpense = "";
  for (const row of rows) {
    const date = wibDate(row.occurredAt);
    const category = row.category?.name ?? "Tanpa kategori";
    if (row.type === "INCOME") {
      if (date <= sameDate) incomeSoFar += row.amount;
      continue;
    }
    if (date > lastExpense) lastExpense = date;
    if (date.startsWith(before)) expense += row.amount;
    if (category === BILLS) continue;
    add(perDay, date, row.amount);
    if (date <= sameDate) add(dailySoFar, category, row.amount);
  }

  const usual = Array.from({ length: USUAL_DAYS }, (_, i) => perDay.get(shiftDate(today, -1 - i)) ?? 0).sort((a, b) => a - b);
  const sinceLast = lastExpense ? (Date.parse(today) - Date.parse(lastExpense)) / 86_400_000 : 0;
  return {
    usualPerDay: usual[(USUAL_DAYS - 1) / 2],
    quietDays: Math.max(0, sinceLast - 1),
    lastMonth: { expense, incomeSoFar, dailySoFar: [...dailySoFar].map(([category, total]) => ({ category, total })) },
  };
}
