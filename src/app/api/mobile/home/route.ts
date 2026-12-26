import { getDb } from "@/lib/db";
import { categoryEmoji } from "@/lib/finance/category-style";
import { homeData } from "@/lib/finance/home";
import { monthInsight } from "@/lib/finance/insight";
import { monthLabel } from "@/lib/finance/pace";
import { dueLabel } from "@/lib/finance/reminders";
import { DEFAULT_LOCALE } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/server";
import { makeT } from "@/lib/i18n/translate";
import { mobileRoute, reply } from "@/lib/mobile-api";

// Isi Beranda untuk aplikasi HP.
//   GET /api/mobile/home

export const GET = mobileRoute(async (user) => {
  // Aplikasi HP baru berbahasa Indonesia.
  const t = makeT(dictionaryFor(DEFAULT_LOCALE));
  const home = await homeData(getDb(), user.id);
  const { income, expense, savings, daysLeft } = home.facts;
  const { tone, text } = monthInsight(home.facts, t);

  return reply({
    month: monthLabel(home.month),
    daysLeft,
    income,
    expense,
    bills: home.bills,
    savings: savings.balance,
    days: home.days,
    budget: { limit: home.budgetLimit, spent: home.budgetSpent },
    reminders: home.reminders.map(({ id, name, amount, diff, plan }) => ({ id, name, amount, diff, plan, due: dueLabel(diff, t) })),
    budgetAlerts: home.budgetAlerts.map((a) => ({ ...a, emoji: categoryEmoji(a.category, a.emoji) })),
    insight: { tone, text },
  });
});
