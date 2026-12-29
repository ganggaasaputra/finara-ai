"use server";

import { requireUser } from "@/lib/auth";
import type { EntryResult } from "@/lib/finance/entry";
import { finishGoal, removeGoal, storeGoal } from "@/lib/finance/goals";
import { refreshFinance } from "@/lib/finance/refresh";
import { recordSaving } from "@/lib/finance/savings";
import { getT } from "@/lib/i18n/server";

function refreshed(result: EntryResult) {
  if (!result.error) refreshFinance();
  return result;
}

/** Buat target baru, atau ubah yang sudah ada bila `id` terisi. */
export async function saveGoal(formData: FormData): Promise<EntryResult> {
  const t = await getT();
  const user = await requireUser();
  const input = {
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    emoji: formData.get("emoji") || null,
    target: formData.get("target"),
    dueMonth: formData.get("dueMonth") || null,
    fromSavings: formData.get("fromSavings") || 0,
  };
  return refreshed(await storeGoal(user.id, input, t));
}

export async function deleteGoal(id: string): Promise<EntryResult> {
  const t = await getT();
  const user = await requireUser();
  return refreshed(await removeGoal(user.id, id, t));
}

export async function completeGoal(id: string): Promise<EntryResult> {
  const t = await getT();
  const user = await requireUser();
  return refreshed(await finishGoal(user.id, id, t));
}

/** Setor ke target atau tarik dari target. `move` memakai tabungan umum, jadi saldo tabungannya tetap. */
export async function saveToGoal(formData: FormData): Promise<EntryResult> {
  const t = await getT();
  const user = await requireUser();
  const input = {
    kind: formData.get("kind"),
    amount: formData.get("amount"),
    note: formData.get("note") ?? "",
    goalId: formData.get("goalId"),
    move: formData.get("move") === "1",
  };
  return refreshed(await recordSaving(user.id, input, t));
}
