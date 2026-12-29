import { z } from "zod";
import { adviseBudget, type BudgetAdvice } from "@/lib/ai/budget-plan";
import { AI_DAILY_LIMIT, takeAiQuota } from "@/lib/ai/usage";
import { currentMonth } from "@/lib/dates";
import { getDb } from "@/lib/db";
import type { Locale } from "@/lib/i18n/config";
import type { T } from "@/lib/i18n/translate";
import { amountInput, type EntryResult } from "./entry";
import { financialPicture, type FinancialPicture } from "./picture";

const BILLS = "Tagihan";
/** Batas dibulatkan supaya mudah diingat. */
const STEP = 10_000;
/** Belanja harian ditekan paling banyak sampai bagian ini dari biasanya. Budget yang lebih kecil tidak akan ditepati. */
const LOWEST_SHARE = 0.7;
const DAYS = 30;

/** `current` = budget yang sudah terpasang, `spent` = yang sudah keluar bulan ini. */
export type PlanRow = { categoryId: string; name: string; emoji: string | null; limit: number; average: number; current: number | null; spent: number; reason: string };
export type BudgetPlan = {
  rows: PlanRow[];
  note: string;
  /** Pemasukan sebulan yang biasa, dan setoran target per bulan. 0 bila belum ada. */
  income: number;
  goals: number;
  /** Rata-rata pengeluaran di kategori yang tidak ikut diusulkan. */
  rest: number;
};
export type PlanResult = { plan: BudgetPlan; error?: undefined } | { plan?: undefined; error: string };

/** Kebiasaan sebulan per kategori, tanpa tagihan. Tanpa bulan sebelumnya, bulan ini diperkirakan sampai penuh. */
function habitsOf(picture: FinancialPicture) {
  return picture.categories
    .filter((c) => c.category !== BILLS && c.category !== "Tanpa kategori")
    .map((c) => ({ ...c, usual: c.average_per_month || Math.round((c.this_month / picture.day_of_month) * DAYS) }))
    .filter((c) => c.usual > 0);
}

/** Bulatkan, lalu perkecil semuanya serentak bila jumlahnya melebihi uang yang tersedia. */
function fit(limits: Map<string, number>, available: number | null): Map<string, number> {
  const total = [...limits.values()].reduce((a, b) => a + b, 0);
  const scale = available !== null && total > available ? available / total : 1;
  return new Map([...limits].map(([name, limit]) => [name, Math.max(STEP, Math.floor((limit * scale) / STEP) * STEP)]));
}

/**
 * Usulan budget lengkap untuk ditinjau pengguna; belum ada yang disimpan. AI memilih angkanya, sedangkan aturan pastinya
 * di sini: tagihan mengikuti daftar tagihan, dan totalnya tidak melebihi pemasukan setelah tagihan dan setoran target.
 * Bila uangnya tidak cukup untuk semuanya, belanja harian tetap masuk akal dan kekurangannya terlihat di layar usulan.
 * Bila AI sedang penuh, usulannya dihitung dari rata-rata, jadi pengguna tidak pulang dengan tangan kosong.
 */
export async function suggestBudget(userId: string, locale: Locale, t: T): Promise<PlanResult> {
  const db = getDb();
  try {
    const [picture, categories] = await Promise.all([
      financialPicture(db, userId),
      db.category.findMany({ where: { userId, kind: "EXPENSE" }, orderBy: { name: "asc" }, select: { id: true, name: true, emoji: true } }),
    ]);
    const habits = habitsOf(picture);
    const income = picture.usual_income;
    if (habits.length === 0 && income === 0) return { error: t("Catat beberapa transaksi dulu, supaya budgetnya sesuai kebiasaanmu.") };
    const money = income - picture.bills_per_month - picture.goals_per_month;
    const lowest = Math.round(habits.reduce((sum, c) => sum + c.usual, 0) * LOWEST_SHARE);
    if (income > 0 && Math.max(money, lowest) <= 0) return { error: t("Tagihan dan setoran targetmu sudah menghabiskan pemasukan. Longgarkan targetmu dulu.") };
    const room = income > 0 ? { limit: Math.max(money, lowest), short: money < lowest } : null;

    const quota = await takeAiQuota(db, userId, "budget", "");
    if (!quota) return { error: t("Batas {limit} usulan budget per hari tercapai. Coba lagi besok.", { limit: AI_DAILY_LIMIT.budget }) };
    let advice: BudgetAdvice;
    try {
      advice = await adviseBudget(picture, categories.map((c) => c.name).filter((name) => name !== BILLS), room, locale);
    } catch (e) {
      console.error("suggestBudget: AI gagal, memakai rata-rata", e);
      await quota.refund();
      if (habits.length === 0) return { error: t("Server AI sedang penuh. Coba lagi sebentar.") };
      advice = {
        budgets: new Map(habits.map((c) => [c.category, { limit: c.usual, reason: t("Mengikuti rata-ratamu") }])),
        note: t("Server AI sedang penuh, jadi usulan ini dihitung dari rata-rata belanjamu."),
      };
    }

    const limits = fit(new Map([...advice.budgets].map(([name, b]) => [name, b.limit])), room?.limit ?? null);
    const of = new Map(picture.categories.map((c) => [c.category, c]));
    const rows = categories.flatMap((c): PlanRow[] => {
      const now = of.get(c.name);
      const base = { categoryId: c.id, name: c.name, emoji: c.emoji, average: now?.average_per_month ?? 0, current: now?.budget ?? null, spent: now?.this_month ?? 0 };
      if (c.name === BILLS) {
        return picture.bills_per_month > 0 ? [{ ...base, limit: Math.ceil(picture.bills_per_month / 1000) * 1000, reason: t("Sesuai daftar tagihanmu") }] : [];
      }
      const limit = limits.get(c.name);
      return limit ? [{ ...base, limit, reason: advice.budgets.get(c.name)?.reason ?? "" }] : [];
    });
    const planned = new Set(rows.map((r) => r.name));
    const rest = picture.categories.filter((c) => !planned.has(c.category)).reduce((sum, c) => sum + c.average_per_month, 0);
    return { plan: { rows: rows.sort((a, b) => b.limit - a.limit), note: advice.note, income, goals: picture.goals_per_month, rest } };
  } catch (e) {
    console.error("suggestBudget error", e);
    return { error: t("Gagal menyusun budget. Coba lagi.") };
  }
}

const planInput = z.array(z.object({ categoryId: z.string().uuid(), limit: amountInput })).min(1).max(60);

/** Simpan beberapa budget sekaligus: semuanya tersimpan, atau tidak sama sekali. */
export async function storeBudgets(userId: string, input: unknown, t: T): Promise<EntryResult> {
  const parsed = planInput.safeParse(input);
  if (!parsed.success) return { error: t("Isi nominal antara Rp1 dan Rp1.000.000.000.") };
  const db = getDb();
  try {
    const own = await db.category.findMany({ where: { userId, kind: "EXPENSE", id: { in: parsed.data.map((b) => b.categoryId) } }, select: { id: true } });
    const ids = new Set(own.map((c) => c.id));
    const rows = parsed.data.filter((b) => ids.has(b.categoryId));
    if (rows.length === 0) return { error: t("Kategori tidak ditemukan. Tutup halaman ini, lalu buka lagi.") };
    const month = currentMonth();
    await db.$transaction(
      rows.map(({ categoryId, limit }) =>
        db.budget.upsert({ where: { userId_categoryId_month: { userId, categoryId, month } }, update: { limit }, create: { userId, categoryId, month, limit } }),
      ),
    );
    return { ok: t("{count} budget tersimpan.", { count: rows.length }) };
  } catch (e) {
    console.error("storeBudgets error", e);
    return { error: t("Gagal menyimpan. Coba lagi.") };
  }
}
