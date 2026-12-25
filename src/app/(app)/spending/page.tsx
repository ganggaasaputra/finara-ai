import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { currentMonth, isMonth, monthRange, shiftMonth, toWib, wibMonth } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { shortMonth } from "@/lib/finance/pace";
import { billItem } from "@/lib/finance/installments";
import { budgetStatus, monthTotals, spendingByCategory } from "@/lib/finance/queries";
import { fundLabel } from "@/lib/finance/sources";
import { weekBuckets } from "@/lib/finance/summary";
import { SpendingView } from "./spending-view";
import { TABS, type Tab } from "./tabs";
import { INTL_TAG } from "@/lib/i18n/config";
import { tr } from "@/lib/i18n/translate";
import { getI18n, getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Statistik") };
}

export default async function SpendingPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; bulan?: string }>;
}) {
  const { t, locale } = await getI18n();
  const user = await requireUser();
  const params = await searchParams;
  const now = currentMonth();
  const month = params.bulan && isMonth(params.bulan) ? params.bulan : now;
  const tab: Tab = TABS.find(({ id }) => id === params.tab)?.id ?? "keluar";
  const { start, end } = monthRange(month);
  const savingsTab = tab === "tabungan";

  const db = getDb();
  const spending = tab === "keluar" ? spendingByCategory(db, user.id, month) : null;
  const [totals, rows, byCategory, budgets, savingRows, savingBalance, savingWindow, bills] = await Promise.all([
    monthTotals(db, user.id, month),
    db.transaction.findMany({
      where: {
        userId: user.id,
        occurredAt: { gte: start, lt: end },
        type: tab === "masuk" ? "INCOME" : "EXPENSE",
        ...(tab === "tagihan" ? { category: { name: "Tagihan" } } : {}),
      },
      // Tab tabungan tidak memakai transaksi: take 0 menghindari query yang sia-sia.
      take: savingsTab ? 0 : undefined,
      orderBy: { occurredAt: "desc" },
      include: { category: true, account: { select: { name: true, kind: true, brand: true } } },
    }),
    spending ?? [],
    spending ? budgetStatus(db, user.id, month, spending) : [],
    db.saving.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: savingsTab ? 100 : 0 }),
    savingsTab ? db.saving.aggregate({ where: { userId: user.id }, _sum: { amount: true } }) : null,
    db.saving.findMany({
      where: {
        userId: user.id,
        createdAt: { gte: savingsTab ? monthRange(shiftMonth(month, -5)).start : end, lt: end },
      },
      select: { amount: true, createdAt: true },
    }),
    tab === "tagihan" && month === now
      ? db.bill.findMany({ where: { userId: user.id }, orderBy: [{ dueDay: "asc" }, { name: "asc" }] })
      : [],
  ]);

  const limitOf = new Map(budgets.map((b) => [b.category, b.limit]));
  const emojiOf = new Map(rows.map((r) => [r.category?.name, r.category?.emoji]));

  // Tabungan: selisih setoran dan penarikan per bulan, enam bulan terakhir.
  const months = Array.from({ length: 6 }, (_, i) => shiftMonth(month, i - 5));
  const perMonth = new Map(months.map((m) => [m, 0]));
  for (const s of savingWindow) {
    const key = wibMonth(s.createdAt);
    if (perMonth.has(key)) perMonth.set(key, (perMonth.get(key) ?? 0) + s.amount);
  }

  // Tagihan rutin: hanya untuk bulan berjalan, karena yang disimpan adalah bulan terakhir yang dibayar.
  const today = toWib(new Date()).getUTCDate();
  const billItems = bills.map((b) => billItem(b, now, today));
  const unpaid = billItems.filter((b) => !b.paid && !b.later).reduce((s, b) => s + b.amount, 0);

  const paidTotal = rows.reduce((s, t) => s + t.amount, 0);
  const second =
    tab === "tabungan"
      ? { label: t("Bulan ini"), value: perMonth.get(month) ?? 0 }
      : tab === "tagihan" && month === now
        ? { label: t("Belum dibayar"), value: unpaid }
        : { label: t("Sisa bulan ini"), value: totals.net };

  return (
    <SpendingView
      data={{
        tab,
        month,
        currentMonth: now,
        total: tab === "tabungan" ? (savingBalance?._sum.amount ?? 0) : paidTotal,
        second,
        bars:
          tab === "tabungan"
            ? months.map((mo) => ({ label: shortMonth(mo, INTL_TAG[locale]), total: perMonth.get(mo) ?? 0 }))
            : weekBuckets(rows.map((row) => ({ at: row.occurredAt, amount: row.amount })), month),
        categories: byCategory.map((c) => ({ name: c.category, emoji: emojiOf.get(c.category), spent: c.total, limit: limitOf.get(c.category) })),
        items:
          tab === "tabungan"
            ? savingRows.map((s) => ({
                id: s.id,
                title: s.note || (s.amount > 0 ? t("Setoran tabungan") : t("Penarikan tabungan")),
                category: "Tabungan",
                at: s.createdAt,
                amount: Math.abs(s.amount),
                income: s.amount > 0,
              }))
            : rows.map((row) => ({
                id: row.id,
                title: row.note || t(row.category?.name ?? tr("Tanpa kategori")),
                category: row.category?.name ?? "Tanpa kategori",
                emoji: row.category?.emoji ?? null,
                color: row.category?.color ?? null,
                at: row.occurredAt,
                amount: row.amount,
                income: row.type === "INCOME",
                fund: { label: fundLabel(row.account, row.method, t), method: row.method, kind: row.account.kind, brand: row.account.brand },
              })),
        bills: tab === "tagihan" && month === now ? billItems : undefined,
      }}
    />
  );
}
