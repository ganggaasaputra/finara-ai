"use server";

import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { clearUnlock, grantUnlock, matchPin } from "@/lib/pin-lock";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";

/** Buka kunci. `ok` berarti PIN benar: layar yang memutar animasi lalu pindah ke Beranda. */
export async function unlock(pin: string): Promise<{ error?: string; ok?: boolean }> {
  const t = await getT();
  const user = await requireSession();
  const match = await matchPin(user.id, pin, t);
  if (!match) redirect("/dashboard");
  if ("error" in match) return { error: match.error };
  await grantUnlock(user.id, match.hash);
  return { ok: true };
}

/** Lupa PIN: keluar, dan PIN lama dihapus setelah berhasil masuk lagi dengan password atau Google. */
export async function forgotPin() {
  const user = await requireSession();
  const db = getDb();
  await db.pin.updateMany({ where: { userId: user.id }, data: { resetFrom: user.lastSignInAt } });
  await clearUnlock();
  await (await createSupabaseServer()).auth.signOut();
  redirect("/login");
}
