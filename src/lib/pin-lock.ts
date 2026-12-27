import { cache } from "react";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import type { T } from "@/lib/i18n/translate";
import { checkUnlock, hashPin, signUnlock, toHex } from "@/lib/pin-crypto";

const MAX_ATTEMPTS = 5;
const WAIT_MS = 15 * 60 * 1000;
const COOKIE = "unlocked";
const UNLOCK_MS = 60 * 60 * 1000;
const RECOVERY_COOKIE = "recovery";
const RECOVERY_MS = 15 * 60 * 1000;

const SECURE = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;

// Aplikasi HP tidak memakai cookie, jadi tokennya disimpan aplikasi. Tanda tangannya dibedakan supaya token HP tidak
// bisa dipakai sebagai cookie web, dan sebaliknya.
const mobileOf = (userId: string) => `mobile:${userId}`;

/** True bila user punya PIN dan browser ini belum membukanya. */
export async function isLocked(userId: string, lastSignInAt: string) {
  return lockedFor(userId, lastSignInAt, (await cookies()).get(COOKIE)?.value, userId);
}

/** Seperti isLocked, untuk aplikasi HP. `token` berasal dari mobileUnlock. */
export async function isMobileLocked(userId: string, lastSignInAt: string, token: string | null) {
  return lockedFor(userId, lastSignInAt, token ?? undefined, mobileOf(userId));
}

async function lockedFor(userId: string, lastSignInAt: string, token: string | undefined, signedFor: string) {
  const db = getDb();
  const pin = await db.pin.findUnique({ where: { userId } });
  if (!pin) return false;
  // "Lupa PIN" lalu masuk lagi dengan password atau Google: PIN lama dibuang.
  if (pin.resetFrom !== null && pin.resetFrom !== lastSignInAt) {
    await db.pin.deleteMany({ where: { userId } });
    return false;
  }
  return !(await checkUnlock(token, pin.hash, signedFor));
}

/** Hanya untuk Server Action: menandai browser ini sudah membuka kunci selama satu jam. */
export async function grantUnlock(userId: string, pinHash: string) {
  (await cookies()).set(COOKIE, await signUnlock(pinHash, userId, Date.now() + UNLOCK_MS), SECURE);
}

/** Tanda bahwa aplikasi HP sudah membuka kunci. Berlaku satu jam, sama seperti di web. */
export async function mobileUnlock(userId: string, pinHash: string) {
  const expiresAt = Date.now() + UNLOCK_MS;
  return { token: await signUnlock(pinHash, mobileOf(userId), expiresAt), expiresAt };
}

/** Lupa PIN: PIN lama dihapus setelah user berhasil masuk lagi dengan password atau Google. */
export async function forgetPin(userId: string, lastSignInAt: string) {
  await getDb().pin.updateMany({ where: { userId }, data: { resetFrom: lastSignInAt } });
}

export async function clearUnlock() {
  (await cookies()).delete(COOKIE);
}

/** Nilainya datang dari browser, jadi jenisnya ikut diperiksa. */
export const isPin = (pin: unknown): pin is string => typeof pin === "string" && /^\d{4}$/.test(pin);

const waitMessage = (t: T, until: Date) =>
  t("Terlalu banyak percobaan salah. Coba lagi dalam {minutes} menit.", { minutes: Math.max(1, Math.ceil((until.getTime() - Date.now()) / 60000)) });

/**
 * Cocokkan PIN yang diketik dengan yang tersimpan. Membuka kunci, mengubah PIN, dan mengubah password sama-sama lewat
 * sini, jadi batas percobaannya dihitung bersama. `hash` berarti cocok; null berarti user belum punya PIN.
 */
export async function matchPin(userId: string, pin: unknown, t: T): Promise<{ hash: string } | { error: string } | null> {
  if (!isPin(pin)) return { error: t("PIN harus 4 angka.") };

  const db = getDb();
  const where = { userId };
  // Masa jeda sudah lewat: hitungan mulai lagi dari nol.
  await db.pin.updateMany({ where: { ...where, lockedUntil: { lte: new Date() } }, data: { attempts: 0, lockedUntil: null } });
  if (!(await db.pin.findUnique({ where }))) return null;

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
  return { hash: record.hash };
}

/** Simpan PIN baru dengan garam baru. Hasilnya hash-nya, atau null bila gagal. PIN lamanya harus sudah diperiksa pemanggil. */
export async function storePin(userId: string, pin: string): Promise<string | null> {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  const data = { hash: await hashPin(pin, salt), salt, attempts: 0, lockedUntil: null, resetFrom: null };
  try {
    await getDb().pin.upsert({ where: { userId }, create: { userId, ...data }, update: data });
    return data.hash;
  } catch (e) {
    console.error("storePin error", e);
    return null;
  }
}

// Lupa password sekaligus belum memasukkan PIN: link di email sudah membuktikan pemiliknya, jadi password boleh
// diganti tanpa PIN. Buktinya ditandatangani dengan hash PIN, supaya tidak bisa dikarang di browser.
const recoveryOf = (userId: string) => `recovery:${userId}`;

const pinHashOf = async (userId: string) =>
  (await getDb().pin.findUnique({ where: { userId }, select: { hash: true } }))?.hash;

/** True bila user sudah membuat PIN. Judul dan isi halaman sama-sama menanyakannya; cache() membuat kuerinya cukup sekali. */
export const hasPin = cache(async (userId: string) => (await pinHashOf(userId)) !== undefined);

/** Dipanggil setelah link "lupa password" dari email terbukti sah. Berlaku 15 menit di browser ini. */
export async function grantRecovery(userId: string) {
  const hash = await pinHashOf(userId);
  if (!hash) return;
  (await cookies()).set(RECOVERY_COOKIE, await signUnlock(hash, recoveryOf(userId), Date.now() + RECOVERY_MS), {
    ...SECURE,
    maxAge: RECOVERY_MS / 1000,
  });
}

export async function inRecovery(userId: string) {
  const token = (await cookies()).get(RECOVERY_COOKIE)?.value;
  const hash = token && (await pinHashOf(userId));
  return hash ? checkUnlock(token, hash, recoveryOf(userId)) : false;
}

export async function clearRecovery() {
  (await cookies()).delete(RECOVERY_COOKIE);
}
