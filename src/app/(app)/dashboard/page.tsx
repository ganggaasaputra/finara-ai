import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { monthOverview } from "@/lib/finance/overview";
import { budgetAlerts, listSources } from "@/lib/finance/queries";
import { upcomingBills } from "@/lib/finance/reminders";
import { payBill } from "../transactions/bill-saving-actions";
import { deleteBudget, setBudget } from "./actions";
import { HomeView } from "./home-view";

export default async function DashboardPage() {
  const user = await requireUser();
  const db = getDb();
  const [overview, categories, pref, sources] = await Promise.all([
    monthOverview(db, user.id),
    db.category.findMany({ where: { userId: user.id, kind: "EXPENSE" }, orderBy: { name: "asc" } }),
    db.reminderPref.findUnique({ where: { userId: user.id }, select: { budgetAlerts: true } }),
    listSources(db, user.id),
  ]);
  const { budgets, facts } = overview;
  // Nama kategori unik per pengguna, jadi bisa dipakai untuk mencari barisnya.
  const categoryOf = (name: string) => categories.find((c) => c.name === name);

  return (
    <HomeView
      setBudget={setBudget}
      deleteBudget={deleteBudget}
      payBill={payBill}
      data={{
        reminders: upcomingBills(overview.bills),
        sources,
        // Tanpa baris pengaturan, peringatan budget menyala (bawaan).
        budgetAlerts: pref?.budgetAlerts === false ? [] : budgetAlerts(budgets).map((a) => ({ ...a, emoji: categoryOf(a.category)?.emoji ?? null })),
        month: overview.month,
        days: overview.days,
        bills: overview.billsPaid,
        facts,
        budgets: budgets.map((b) => {
          const category = categoryOf(b.category);
          return { categoryId: category?.id ?? "", name: b.category, emoji: category?.emoji ?? null, limit: b.limit, spent: b.spent };
        }),
        budgetLimit: budgets.reduce((s, b) => s + b.limit, 0),
        budgetSpent: budgets.reduce((s, b) => s + b.spent, 0),
        categories: categories.map(({ id, name, emoji }) => ({ id, name, emoji })),
      }}
    />
  );
}
