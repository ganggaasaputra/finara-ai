"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { stopBudget, storeBudget } from "@/lib/finance/budgets";
import type { EntryResult } from "@/lib/finance/entry";
import { getT } from "@/lib/i18n/server";

function refreshed(result: EntryResult) {
  if (!result.error) {
    revalidatePath("/dashboard");
    revalidatePath("/spending");
  }
  return result;
}

/** Tetapkan (atau ubah) budget sebuah kategori pengeluaran mulai bulan berjalan. Kembalian kosong berarti tersimpan. */
export async function setBudget(formData: FormData): Promise<EntryResult> {
  const t = await getT();
  const user = await requireUser();
  return refreshed(await storeBudget(user.id, formData.get("categoryId"), formData.get("limit"), t));
}

/** Hentikan budget sebuah kategori mulai bulan berjalan. Bulan-bulan sebelumnya tetap punya budgetnya. */
export async function deleteBudget(formData: FormData): Promise<EntryResult> {
  const t = await getT();
  const user = await requireUser();
  return refreshed(await stopBudget(user.id, formData.get("categoryId"), t));
}
