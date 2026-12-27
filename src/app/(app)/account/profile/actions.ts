"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { storeProfile, type ProfileErrors, type ProfileValues } from "@/lib/profile";
import { renameSessionUser } from "@/lib/supabase/server";

/** Simpan perubahan data diri. Kembalian kosong berarti tersimpan. */
export async function updateProfile(values: ProfileValues): Promise<{ errors?: ProfileErrors; error?: string }> {
  const t = await getT();
  const user = await requireUser();
  const { errors, error } = await storeProfile(user.id, values, t, renameSessionUser);
  if (errors || error) return { errors, error };
  // Seluruh layout, karena nama juga tampil di menu atas.
  revalidatePath("/", "layout");
  return {};
}
