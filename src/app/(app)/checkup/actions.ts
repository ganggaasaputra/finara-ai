"use server";

import { requireUser } from "@/lib/auth";
import { runCheckup } from "@/lib/finance/checkup";
import type { EntryResult } from "@/lib/finance/entry";
import { refreshFinance } from "@/lib/finance/refresh";
import { getT } from "@/lib/i18n/server";

/** Buat Cek Finansial minggu ini. */
export async function startCheckup(): Promise<EntryResult> {
  const t = await getT();
  const user = await requireUser();
  const result = await runCheckup(user.id, t);
  if (!result.error) refreshFinance();
  return result;
}
