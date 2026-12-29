"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createBill, removeBill, settleBill, updateBill } from "@/lib/finance/bills";
import type { EntryResult } from "@/lib/finance/entry";
import { refreshFinance } from "@/lib/finance/refresh";
import { recordSaving, removeSaving } from "@/lib/finance/savings";
import { setFlash } from "@/lib/flash";
import { getT } from "@/lib/i18n/server";

/** Kembali ke daftarnya di Transaksi dan tampilkan hasilnya di sana. Dipakai juga oleh tombol Bayar di Beranda. */
async function backToList(jenis: "tabungan" | "tagihan", result: EntryResult | null) {
  // Barisnya tidak dikenal: tidak ada yang berubah dan tidak ada yang perlu dikabarkan.
  if (!result) return;
  refreshFinance();
  setFlash(await cookies(), result);
  redirect(`/transactions?jenis=${jenis}#riwayat`);
}

export async function changeSaving(formData: FormData): Promise<EntryResult> {
  const t = await getT();
  const user = await requireUser();
  const result = await recordSaving(user.id, { kind: formData.get("kind"), amount: formData.get("amount"), note: formData.get("note") ?? "", goalId: formData.get("goalId") || null }, t);
  refreshFinance();
  return result;
}

export async function deleteSaving(formData: FormData) {
  const t = await getT();
  const user = await requireUser();
  await backToList("tabungan", await removeSaving(user.id, formData.get("id"), t));
}

const billFields = (formData: FormData) => ({
  name: formData.get("name"),
  amount: formData.get("amount"),
  dueDay: formData.get("dueDay"),
  totalMonths: formData.get("totalMonths") || undefined,
  paidCount: formData.get("paidCount") || 0,
});

export async function addBill(formData: FormData): Promise<EntryResult> {
  const t = await getT();
  const user = await requireUser();
  const result = await createBill(user.id, billFields(formData), t);
  refreshFinance();
  return result;
}

export async function editBill(formData: FormData): Promise<EntryResult> {
  const t = await getT();
  const user = await requireUser();
  const result = await updateBill(user.id, formData.get("id"), billFields(formData), t);
  if (!result.error) refreshFinance();
  return result;
}

export async function deleteBill(formData: FormData) {
  const t = await getT();
  const user = await requireUser();
  await backToList("tagihan", await removeBill(user.id, formData.get("id"), t));
}

/** Menandai tagihan bulan ini lunas dan mencatatnya sebagai pengeluaran kategori Tagihan. */
export async function payBill(formData: FormData) {
  const t = await getT();
  const user = await requireUser();
  await backToList("tagihan", await settleBill(user.id, formData.get("id"), formData.get("sourceId"), formData.get("method"), t));
}
