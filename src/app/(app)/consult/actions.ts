"use server";

import { requireUser } from "@/lib/auth";
import { consult } from "@/lib/finance/consult";
import type { EntryResult } from "@/lib/finance/entry";
import { refreshFinance } from "@/lib/finance/refresh";
import { getT } from "@/lib/i18n/server";

/** Konsultasi tentang satu topik. Hasilnya tersimpan dan dibuka di `/consult?topik=...`. */
export async function startConsult(topic: string, note: string): Promise<EntryResult> {
  const t = await getT();
  const user = await requireUser();
  const result = await consult(user.id, topic, note, t);
  if (!result.error) refreshFinance();
  return result;
}
