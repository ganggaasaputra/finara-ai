"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import type { EntryResult } from "@/lib/finance/entry";
import { refreshFinance } from "@/lib/finance/refresh";
import { readStatement, saveStatement, type StatementInput, type StatementResult } from "@/lib/finance/statement";
import { setFlash } from "@/lib/flash";
import { getT } from "@/lib/i18n/server";

/** Baca mutasi. Belum ada yang tersimpan sampai pengguna memeriksanya. */
export async function readMutation(formData: FormData): Promise<StatementResult> {
  const t = await getT();
  const user = await requireUser();
  return readStatement(user.id, formData.getAll("files"), t);
}

/** Simpan baris yang dipilih, lalu buka Riwayat. Hanya kembali ke pemanggilnya bila gagal. */
export async function saveMutation(input: StatementInput): Promise<EntryResult> {
  const t = await getT();
  const user = await requireUser();
  const result = await saveStatement(user.id, input, t);
  if (result.error) return result;
  refreshFinance();
  setFlash(await cookies(), result);
  redirect("/transactions#riwayat");
}
