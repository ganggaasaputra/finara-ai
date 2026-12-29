"use server";

import { requireUser } from "@/lib/auth";
import { stopBudget, storeBudget } from "@/lib/finance/budgets";
import { storeBudgets, suggestBudget, type PlanResult } from "@/lib/finance/budget-plan";
import type { EntryResult } from "@/lib/finance/entry";
import { refreshFinance } from "@/lib/finance/refresh";
import { getI18n, getT } from "@/lib/i18n/server";

function refreshed(result: EntryResult) {
  if (!result.error) refreshFinance();
  return result;
}

/** Tetapkan (atau ubah) budget sebuah kategori mulai bulan berjalan. */
export async function setBudget(categoryId: string, limit: number): Promise<EntryResult> {
  const t = await getT();
  const user = await requireUser();
  const result = await storeBudget(user.id, categoryId, limit, t);
  return refreshed(result.error ? result : { ok: t("Budget tersimpan") });
}

/** Hentikan budget sebuah kategori mulai bulan berjalan. Bulan-bulan sebelumnya tetap punya budgetnya. */
export async function deleteBudget(categoryId: string): Promise<EntryResult> {
  const t = await getT();
  const user = await requireUser();
  const result = await stopBudget(user.id, categoryId, t);
  return refreshed(result.error ? result : { ok: t("Budget dihapus") });
}

/** Usulan budget dari AI. Belum ada yang tersimpan sampai pengguna menyetujuinya. */
export async function suggestPlan(): Promise<PlanResult> {
  const { t, locale } = await getI18n();
  const user = await requireUser();
  return suggestBudget(user.id, locale, t);
}

export async function savePlan(rows: { categoryId: string; limit: number }[]): Promise<EntryResult> {
  const t = await getT();
  const user = await requireUser();
  return refreshed(await storeBudgets(user.id, rows, t));
}
