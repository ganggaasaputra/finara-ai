"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { hashPin, toHex } from "@/lib/pin-crypto";
import { grantUnlock, hasPin, isPin, matchPin } from "@/lib/pin-lock";
import { getT } from "@/lib/i18n/server";

/**
 * Langkah pertama mengubah PIN atau password. savePin dan updatePassword tetap memeriksa PIN-nya lagi,
 * jadi langkah ini tidak bisa dilewati.
 */
export async function checkPin(pin: string): Promise<{ error?: string }> {
  const t = await getT();
  const user = await requireUser();
  const match = await matchPin(user.id, pin, t);
  return match && "error" in match ? { error: match.error } : {};
}

/**
 * Simpan PIN milik user yang sedang masuk. Hanya mengembalikan nilai kalau gagal. Yang sudah punya PIN wajib
 * menyertakan PIN lamanya. `fromProfile` dikirim browser, jadi hanya dipakai untuk memilih halaman tujuan.
 */
export async function savePin(pin: string, fromProfile: boolean, oldPin?: string): Promise<{ error: string }> {
  const t = await getT();
  const user = await requireUser();
  if (!isPin(pin)) return { error: t("PIN harus 4 angka.") };

  const firstTime = !(await hasPin(user.id));
  if (!firstTime) {
    // Layarnya masih "Buat PIN" padahal PIN sudah ada, misalnya dibuat di tab lain: buka lagi supaya PIN lama diminta.
    if (oldPin === undefined) redirect("/pin?dari=profil");
    const match = await matchPin(user.id, oldPin, t);
    if (match && "error" in match) return { error: match.error };
  }

  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  const data = { hash: await hashPin(pin, salt), salt, attempts: 0, lockedUntil: null, resetFrom: null };
  try {
    await getDb().pin.upsert({ where: { userId: user.id }, create: { userId: user.id, ...data }, update: data });
  } catch {
    return { error: t("PIN belum bisa disimpan. Coba lagi.") };
  }
  // Yang baru membuat PIN tidak perlu langsung memasukkannya lagi.
  await grantUnlock(user.id, data.hash);
  // PIN pertama menutup pendaftaran dengan layar selamat datang. Yang membuatnya belakangan dari Profil tidak perlu melihatnya.
  redirect(firstTime && !fromProfile ? "/welcome" : "/dashboard");
}
