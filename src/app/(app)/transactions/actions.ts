"use server";

import { requireUser } from "@/lib/auth";
import { recordSentence, type QuickAddState } from "@/lib/finance/quick-add";
import type { EntryResult } from "@/lib/finance/entry";
import { changeTransactionFund, createTransaction, removeTransaction, suggestFromNote, updateTransaction, type Suggestion } from "@/lib/finance/record";
import { refreshFinance } from "@/lib/finance/refresh";
import type { Fund } from "@/lib/finance/sources";
import { getT } from "@/lib/i18n/server";
import type { Draft } from "./transaction-dialog";

/** Catat manual. Kembalian kosong berarti tersimpan. */
export async function addTransaction(formData: FormData): Promise<{ error?: string }> {
  const t = await getT();
  const user = await requireUser();
  const result = await createTransaction(
    user.id,
    {
      type: formData.get("type"),
      amount: formData.get("amount"),
      categoryId: formData.get("categoryId") || undefined,
      note: formData.get("note") ?? "",
      date: formData.get("date"),
      sourceId: formData.get("sourceId") ?? undefined,
      method: formData.get("method") ?? undefined,
    },
    t,
  );
  if (!result.error) refreshFinance();
  return result;
}

/** Perbaiki satu catatan dari riwayat. Kembalian kosong berarti tersimpan. */
export async function editTransaction(id: string, draft: Draft, fund: Fund | undefined): Promise<EntryResult> {
  const t = await getT();
  const user = await requireUser();
  const result = await updateTransaction(user.id, id, { ...draft, categoryId: draft.categoryId ?? undefined, ...fund }, t);
  if (!result.error) refreshFinance();
  return result;
}

/** Saran kategori dari catatan transaksi. null bila AI tidak yakin atau jatah hariannya habis. */
export async function suggestCategory(note: string, kind: "EXPENSE" | "INCOME"): Promise<Suggestion> {
  const user = await requireUser();
  return suggestFromNote(user.id, note, kind);
}

/** Isi atau ganti sumber dana catatan yang sudah ada, dari riwayat. */
export async function setTransactionFund(formData: FormData) {
  const user = await requireUser();
  const changed = await changeTransactionFund(user.id, { id: formData.get("id"), sourceId: formData.get("sourceId"), method: formData.get("method") });
  if (changed) refreshFinance("/sources");
}

/** Input cerdas: "makan siang 25 ribu, bensin 30rb" -> transaksi terstruktur lewat Gemini. */
export async function quickAdd(formData: FormData): Promise<QuickAddState> {
  const t = await getT();
  const user = await requireUser();
  const result = await recordSentence(user.id, formData.get("text"), t);
  if (result.ok) refreshFinance();
  return result;
}

export async function deleteTransaction(formData: FormData) {
  const user = await requireUser();
  await removeTransaction(user.id, formData.get("id"));
  refreshFinance();
}
