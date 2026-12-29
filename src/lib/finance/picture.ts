import type { Db } from "@/lib/db";
import { monthlyHabits } from "./habits";
import { dailyAllowance, freeMoney, goalNeed } from "./insight";
import { billItem } from "./installments";
import { monthOverview } from "./overview";
import { spendingByCategory } from "./queries";
import { cashFlowScore } from "./score";

// Gambaran keuangan pengguna untuk fitur AI: konsultasi, cek mingguan, dan usulan budget. Semua angkanya dihitung di sini
// dari fungsi yang sama dengan layarnya, jadi saran AI tidak pernah memakai angka yang berbeda dari yang dilihat pengguna.

export type FinancialPicture = Awaited<ReturnType<typeof financialPicture>>;

/** Nama field-nya bahasa Inggris dan utuh, karena hasilnya dibaca AI. */
export async function financialPicture(db: Db, userId: string) {
  const overview = await monthOverview(db, userId);
  const { month, facts, goals } = overview;
  const [habits, thisMonth, score] = await Promise.all([monthlyHabits(db, userId, month), spendingByCategory(db, userId, month), cashFlowScore(db, userId)]);

  const spentNow = new Map(thisMonth.map((c) => [c.category, c.total]));
  const limits = new Map(overview.budgets.map((b) => [b.category, b.limit]));
  const names = new Set([...habits.byCategory.keys(), ...spentNow.keys(), ...limits.keys()]);
  const bills = overview.bills.map((b) => billItem(b, month, facts.day)).filter((b) => !b.plan?.completed);
  return {
    month,
    day_of_month: facts.day,
    days_left: overview.daysLeft,
    this_month: {
      income: facts.income,
      expense: facts.expense,
      bills_not_paid_yet: facts.unpaid,
      saved: facts.savings.addedThisMonth,
      goal_deposits_still_needed: goalNeed(facts),
      free_to_spend: freeMoney(facts),
      free_per_day: dailyAllowance(facts),
    },
    /** Pemasukan sebulan yang wajar diharapkan: rata-rata bulan lalu, atau bulan ini bila belum ada bulan sebelumnya. */
    usual_income: habits.income || facts.income,
    usual_expense: habits.expense || facts.expense,
    past_months: habits.months,
    categories: [...names]
      .map((name) => ({ category: name, average_per_month: habits.byCategory.get(name) ?? 0, this_month: spentNow.get(name) ?? 0, budget: limits.get(name) ?? null }))
      .sort((a, b) => Math.max(b.average_per_month, b.this_month) - Math.max(a.average_per_month, a.this_month)),
    bills: bills.map((b) => ({
      name: b.name,
      amount_per_month: b.amount,
      due_day: b.due,
      paid_this_month: b.paid,
      overdue: b.overdue,
      ...(b.plan ? { installments_left: b.plan.remainingMonths, installments_total_left: b.plan.remainingAmount } : {}),
    })),
    bills_per_month: bills.reduce((sum, b) => sum + b.amount, 0),
    savings: { total: goals.balance, not_in_any_goal: goals.general },
    goals: goals.items
      .filter((g) => g.state !== "finished")
      .map((g) => ({ name: g.name, target: g.target, saved: g.saved, due_month: g.dueMonth, needed_per_month: g.monthly, status: g.state })),
    goals_per_month: goals.perMonth,
    cash_flow_score: score.ready ? { score: score.score, level: score.level, parts: score.parts } : null,
  };
}
