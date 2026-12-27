import { currentMonth } from "@/lib/dates";
import { categoryEmoji } from "@/lib/finance/category-style";
import { budgetStatus } from "@/lib/finance/queries";
import { mobileRoute, reply } from "@/lib/mobile-api";

// Kategori pengeluaran beserta budgetnya bulan ini. `limit` 0 berarti belum ada budget.
//   GET /api/mobile/budgets

export const GET = mobileRoute(async ({ user, db, t }) => {
  const [categories, budgets] = await Promise.all([
    db.category.findMany({ where: { userId: user.id, kind: "EXPENSE" }, orderBy: { name: "asc" }, select: { id: true, name: true, emoji: true } }),
    budgetStatus(db, user.id, currentMonth()),
  ]);
  // Nama kategori unik per pengguna.
  const budgetOf = new Map(budgets.map((b) => [b.category, b]));
  return reply({
    categories: categories.map((c) => {
      const budget = budgetOf.get(c.name);
      return { ...c, name: t(c.name), emoji: categoryEmoji(c.name, c.emoji), limit: budget?.limit ?? 0, spent: budget?.spent ?? 0 };
    }),
  });
});
