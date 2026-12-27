"use server";

import { requireUser } from "@/lib/auth";
import { refreshFinance } from "@/lib/finance/refresh";
import { archiveSource, storeSource, type AddSourceResult, type SourceInput } from "@/lib/finance/source-store";
import { getT } from "@/lib/i18n/server";

export async function addSource(values: SourceInput): Promise<AddSourceResult> {
  const t = await getT();
  const user = await requireUser();
  const result = await storeSource(user.id, values, t);
  if (!result.error) refreshFinance("/sources");
  return result;
}

/** Hanya disembunyikan dari pilihan. Transaksi yang sudah memakainya tetap ada. */
export async function deleteSource(formData: FormData) {
  const user = await requireUser();
  await archiveSource(user.id, formData.get("id"));
  refreshFinance("/sources");
}
