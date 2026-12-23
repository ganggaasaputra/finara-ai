"use server";

import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { hashPin } from "@/lib/pin-crypto";
import { clearUnlock, grantUnlock } from "@/lib/pin-lock";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n/translate";

const MAX_ATTEMPTS = 5;
const WAIT_MS = 15 * 60 * 1000;

const waitMessage = (t: T, until: Date) =>
  t("Terlalu banyak percobaan salah. Coba lagi dalam {minutes} menit.", { minutes: Math.max(1, Math.ceil((until.getTime() - Date.now()) / 60000)) });

/** Buka kunci. `ok` berarti PIN benar: layar yang memutar animasi lalu pindah ke Beranda. */
export async function unlock(pin: string): Promise<{ error?: string; ok?: boolean }> {
  const t = await getT();
  const user = await requireSession();
  if (typeof pin !== "string" || !/^\d{4}$/.test(pin)) return { error: t("PIN harus 4 angka.") };

  const db = getDb();
  const where = { userId: user.id };
  // Masa jeda sudah lewat: hitungan mulai lagi dari nol.
  await db.pin.updateMany({ where: { ...where, lockedUntil: { lte: new Date() } }, data: { attempts: 0, lockedUntil: null } });
  if (!(await db.pin.findUnique({ where }))) redirect("/dashboard");

  // Percobaan dihitung SEBELUM PIN diperiksa, supaya permintaan serentak tidak bisa melewati batas.
  const record = await db.pin.update({ where, data: { attempts: { increment: 1 } } });
  const lockedUntil = record.lockedUntil ?? new Date(Date.now() + WAIT_MS);
  if (record.lockedUntil || record.attempts > MAX_ATTEMPTS) {
    await db.pin.update({ where, data: { lockedUntil } });
    return { error: waitMessage(t, lockedUntil) };
  }

  if ((await hashPin(pin, record.salt)) !== record.hash) {
    const left = MAX_ATTEMPTS - record.attempts;
    if (left > 0) return { error: t("PIN salah. Sisa {left} percobaan.", { left }) };
    await db.pin.update({ where, data: { lockedUntil } });
    return { error: waitMessage(t, lockedUntil) };
  }

  await db.pin.update({ where, data: { attempts: 0, resetFrom: null } });
  await grantUnlock(user.id, record.hash);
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
