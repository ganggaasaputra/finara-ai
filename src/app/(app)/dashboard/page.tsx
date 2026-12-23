import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { monthProgress } from "@/lib/finance/pace";
import { upcomingBills } from "@/lib/finance/reminders";
import { payBill } from "../spending/actions";
import { budgetAlerts, budgetStatus, monthTotals, spendingByCategory } from "@/lib/finance/queries";
import { setBudget } from "./actions";
import { HomeView } from "./home-view";

export default async function DashboardPage() {
  const user = await requireUser();
  const p = monthProgress();
  const db = getDb();
  const [totals, byCategory, budgets, categories, savings, bills, pref] = await Promise.all([
    monthTotals(db, user.id, p.month),
    spendingByCategory(db, user.id, p.month),
    budgetStatus(db, user.id, p.month),
    db.category.findMany({ where: { userId: user.id, kind: "EXPENSE" }, orderBy: { name: "asc" } }),
    db.saving.aggregate({ where: { userId: user.id }, _sum: { amount: true } }),
    db.bill.findMany({ where: { userId: user.id } }),
    db.reminderPref.findUnique({ where: { userId: user.id }, select: { budgetAlerts: true } }),
  ]);
  const top = byCategory[0];

  return (
    <HomeView
      setBudget={setBudget}
      payBill={payBill}
      data={{
        reminders: upcomingBills(bills),
        // Tanpa baris pengaturan, peringatan budget menyala (bawaan).
        budgetAlerts: pref?.budgetAlerts === false ? [] : budgetAlerts(budgets),
        name: user.name,
        month: p.month,
        daysLeft: p.daysLeft,
        income: totals.income,
        expense: totals.expense,
        bills: byCategory.find((c) => c.category === "Tagihan")?.total ?? 0,
        savings: savings._sum.amount ?? 0,
        budgetLimit: budgets.reduce((s, b) => s + b.limit, 0),
        budgetSpent: budgets.reduce((s, b) => s + b.spent, 0),
        topCategory: top ? { name: top.category, total: top.total } : null,
        categories: categories.map(({ id, name }) => ({ id, name })),
      }}
    />
  );
}
