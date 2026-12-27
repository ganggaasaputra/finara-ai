"use server";

import { requireUser } from "@/lib/auth";
import { recordReceipt, type ScanResult } from "@/lib/finance/receipt";
import { refreshFinance } from "@/lib/finance/refresh";
import { getT } from "@/lib/i18n/server";

/** Scan foto struk -> satu transaksi pengeluaran. Gambar tidak disimpan. */
export async function scanReceipt(formData: FormData): Promise<ScanResult> {
  const t = await getT();
  const user = await requireUser();
  const result = await recordReceipt(user.id, formData.get("receipt"), t);
  if (result.ok) refreshFinance();
  return result;
}
