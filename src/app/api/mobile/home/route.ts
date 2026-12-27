import { categoryEmoji } from "@/lib/finance/category-style";
import { homeData } from "@/lib/finance/home";
import { monthInsight } from "@/lib/finance/insight";
import { monthLabel } from "@/lib/finance/pace";
import { dueLabel } from "@/lib/finance/reminders";
import { INTL_TAG } from "@/lib/i18n/config";
import { mobileRoute, reply } from "@/lib/mobile-api";

// Isi Beranda untuk aplikasi HP.
//   GET /api/mobile/home

export const GET = mobileRoute(async ({ user, db, t, locale }) => {
  const home = await homeData(db, user.id);
  const { income, expense, savings, daysLeft } = home.facts;
  const { tone, text } = monthInsight(home.facts, t);

  return reply({
    month: monthLabel(home.month, INTL_TAG[locale]),
    daysLeft,
    income,
    expense,
    bills: home.bills,
    savings: savings.balance,
    days: home.days,
    budget: { limit: home.budgetLimit, spent: home.budgetSpent },
    reminders: home.reminders.map(({ id, name, amount, diff, payable, plan }) => ({ id, name, amount, diff, payable, plan, due: dueLabel(diff, t) })),
    budgetAlerts: home.budgetAlerts.map((a) => ({ ...a, category: t(a.category), emoji: categoryEmoji(a.category, a.emoji) })),
    insight: { tone, text },
  });
});
