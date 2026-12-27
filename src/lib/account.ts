import { z } from "zod";
import { getDb } from "@/lib/db";
import type { Locale } from "@/lib/i18n/config";
import type { T } from "@/lib/i18n/translate";
import type { EntryResult } from "@/lib/finance/entry";

// Pengaturan akun yang bisa diubah dari web dan dari aplikasi HP.

// Hanya JPEG kecil hasil olahan browser atau aplikasi HP; tidak menerima URL atau SVG.
const avatarInput = z
  .string()
  .max(60_000)
  .regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/);

export async function storeAvatar(userId: string, image: unknown, t: T): Promise<EntryResult> {
  const parsed = avatarInput.safeParse(image);
  if (!parsed.success) return { error: t("Foto tidak bisa dipakai. Coba foto lain.") };
  try {
    await getDb().avatar.upsert({ where: { userId }, create: { userId, image: parsed.data }, update: { image: parsed.data } });
    return {};
  } catch {
    return { error: t("Foto belum bisa disimpan. Coba lagi.") };
  }
}

const preferenceInput = z.union([z.strictObject({ emailBills: z.boolean() }), z.strictObject({ budgetAlerts: z.boolean() })]);

/**
 * Simpan satu saklar pengingat. Tersimpan per pengguna; tanpa baris pengaturan, bawaannya berlaku.
 * Bahasa ikut disimpan bersama email tagihan, karena penjadwal email tidak tahu bahasa yang sedang dipakai.
 */
export async function storePreference(userId: string, input: unknown, locale: Locale, t: T): Promise<EntryResult> {
  // Isinya datang dari browser atau aplikasi HP, jadi tipe TypeScript saja tidak menjaminnya.
  const parsed = preferenceInput.safeParse(input);
  if (!parsed.success) return { error: t("Pengaturan tidak valid.") };
  const data = "emailBills" in parsed.data ? { ...parsed.data, locale } : parsed.data;
  try {
    await getDb().reminderPref.upsert({ where: { userId }, create: { userId, ...data }, update: data });
    return {};
  } catch {
    return { error: t("Belum bisa menyimpan. Coba lagi.") };
  }
}
