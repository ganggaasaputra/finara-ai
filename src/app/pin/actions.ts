"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { hashPin, toHex } from "@/lib/pin-crypto";
import { grantUnlock } from "@/lib/pin-lock";
import { getT } from "@/lib/i18n/server";

/** Simpan PIN milik user yang sedang masuk. Hanya mengembalikan nilai kalau gagal. */
export async function savePin(pin: string): Promise<{ error: string }> {
  const t = await getT();
  const user = await requireUser();
  if (typeof pin !== "string" || !/^\d{4}$/.test(pin)) return { error: t("PIN harus 4 angka.") };

  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  const data = { hash: await hashPin(pin, salt), salt, attempts: 0, lockedUntil: null, resetFrom: null };
  const db = getDb();
  let firstTime = false;
  try {
    firstTime = !(await db.pin.findUnique({ where: { userId: user.id }, select: { userId: true } }));
    await db.pin.upsert({ where: { userId: user.id }, create: { userId: user.id, ...data }, update: data });
  } catch {
    return { error: t("PIN belum bisa disimpan. Coba lagi.") };
  }
  // Yang baru membuat PIN tidak perlu langsung memasukkannya lagi.
  await grantUnlock(user.id, data.hash);
  // PIN pertama menutup pendaftaran dengan layar selamat datang.
  redirect(firstTime ? "/welcome" : "/dashboard");
}
