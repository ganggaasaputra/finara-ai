import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { monthlyHabits } from "@/lib/finance/habits";
import { budgetLeft, dailyAllowance } from "@/lib/finance/insight";
import { billItem } from "@/lib/finance/installments";
import { monthOverview } from "@/lib/finance/overview";
import { monthLabel } from "@/lib/finance/pace";
import { spendingByCategory } from "@/lib/finance/queries";
import { INTL_TAG } from "@/lib/i18n/config";
import { getI18n, getT } from "@/lib/i18n/server";
import { BudgetBoard } from "./budget-board";

/** Usulan dari AI dikerjakan lewat server action di halaman ini, dan bisa memakan waktu saat server AI ramai. */
export const maxDuration = 60;

const BILLS = "Tagihan";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Budget") };
}

export default async function BudgetPage() {
  const user = await requireUser();
  const { locale } = await getI18n();
  const db = getDb();
  const [overview, categories] = await Promise.all([
    monthOverview(db, user.id),
    db.category.findMany({ where: { userId: user.id, kind: "EXPENSE" }, orderBy: { name: "asc" }, select: { id: true, name: true, emoji: true } }),
  ]);
  const { month, facts, daysLeft, goals } = overview;
  const [habits, spending] = await Promise.all([monthlyHabits(db, user.id, month), spendingByCategory(db, user.id, month)]);

  const active = new Map(overview.budgets.map((b) => [b.category, b]));
  const spent = new Map(spending.map((c) => [c.category, c.total]));
  const rows = categories.map((c) => ({
    ...c,
    average: habits.byCategory.get(c.name) ?? 0,
    limit: active.get(c.name)?.limit ?? null,
    spent: spent.get(c.name) ?? 0,
  }));

  // Yang bisa ditabung kalau semua budget ditepati: pemasukan biasa dikurangi budget, tagihan, dan kebiasaan di kategori lain.
  const income = habits.income || facts.income;
  const bills = overview.bills
    .map((b) => billItem(b, month, facts.day))
    .filter((b) => !b.plan?.completed)
    .reduce((sum, b) => sum + b.amount, 0);
  const planned = [...new Set([...habits.byCategory.keys(), ...active.keys(), BILLS])].reduce(
    (sum, name) => sum + (active.get(name)?.limit ?? ((name === BILLS && bills) || (habits.byCategory.get(name) ?? 0))),
    0,
  );

  return (
    <BudgetBoard
      month={monthLabel(month, INTL_TAG[locale])}
      day={facts.day}
      days={facts.day + daysLeft - 1}
      rows={rows}
      allowance={dailyAllowance(facts)}
      dailyLeft={budgetLeft(facts)}
      room={income > 0 && active.size > 0 ? Math.floor((income - planned) / 10_000) * 10_000 : null}
      goals={goals.perMonth}
    />
  );
}
