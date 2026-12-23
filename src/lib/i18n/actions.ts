"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { getUserOrNull } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { LOCALE_COOKIE, isLocale } from "./config";

/** Simpan pilihan bahasa di cookie selama setahun, lalu muat ulang halaman dengan bahasa baru. */
export async function setLocale(locale: string): Promise<void> {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  await syncReminderLocale(locale);
  revalidatePath("/", "layout");
}

/**
 * Email pengingat dikirim penjadwal yang tidak punya cookie, jadi bahasa pilihan pengguna ikut disimpan
 * di pengaturan pengingatnya. Gagal di sini tidak boleh menggagalkan ganti bahasa.
 */
async function syncReminderLocale(locale: string): Promise<void> {
  try {
    const user = await getUserOrNull();
    if (!user) return;
    const db = getDb();
    await db.reminderPref.updateMany({ where: { userId: user.id }, data: { locale } });
  } catch (e) {
    console.error("syncReminderLocale error", e);
  }
}
