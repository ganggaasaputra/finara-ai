"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { removeCategory, storeCategory } from "@/lib/finance/categories";
import type { EntryResult } from "@/lib/finance/entry";
import { refreshFinance } from "@/lib/finance/refresh";
import { setFlash } from "@/lib/flash";
import { getT } from "@/lib/i18n/server";

const BASE = "/account/categories";

/** Muat ulang halaman yang menampilkan kategori, lalu kembali ke daftar dengan pesan. */
async function done(result: EntryResult, keep = ""): Promise<never> {
  refreshFinance(BASE);
  setFlash(await cookies(), result);
  redirect(result.error && keep ? `${BASE}?${keep}` : BASE);
}

export async function saveCategory(formData: FormData) {
  const t = await getT();
  const user = await requireUser();
  const id = formData.get("id");
  const result = await storeCategory(
    user.id,
    { id: id || undefined, name: formData.get("name") ?? "", kind: formData.get("kind"), emoji: formData.get("emoji") },
    t,
  );
  // Bila gagal, kembali ke form yang sama supaya pengguna bisa memperbaikinya.
  await done(result, id ? `edit=${encodeURIComponent(String(id))}` : "new=1");
}

export async function deleteCategory(formData: FormData) {
  const t = await getT();
  const user = await requireUser();
  await done(await removeCategory(user.id, formData.get("id"), t));
}
