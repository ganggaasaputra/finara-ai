"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { storeProfile } from "@/lib/profile";
import { renameSessionUser } from "@/lib/supabase/server";

export type SetupState = { error?: string };

/** Simpan data diri dari pengaturan awal, lalu lanjut ke verifikasi. */
export async function saveProfile(_prev: SetupState, formData: FormData): Promise<SetupState> {
  const t = await getT();
  const user = await requireUser();
  const { created, errors, error } = await storeProfile(user.id, Object.fromEntries(formData), t, renameSessionUser);
  if (error || errors) return { error: error ?? Object.values(errors!).join(". ") };
  redirect(created ? "/verification" : "/dashboard");
}
