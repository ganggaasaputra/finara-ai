import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import { checkUnlock, signUnlock } from "@/lib/pin-crypto";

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

/** True bila user punya PIN dan browser ini belum membukanya. */
export async function isLocked(userId: string, lastSignInAt: string) {
  const db = getDb();
  const pin = await db.pin.findUnique({ where: { userId } });
  if (!pin) return false;
  // "Lupa PIN" lalu masuk lagi dengan password atau Google: PIN lama dibuang.
  if (pin.resetFrom !== null && pin.resetFrom !== lastSignInAt) {
    await db.pin.deleteMany({ where: { userId } });
    return false;
  }
  return !(await checkUnlock((await cookies()).get(COOKIE)?.value, pin.hash, userId));
}

/** Hanya untuk Server Action: menandai browser ini sudah membuka kunci selama satu jam. */
export async function grantUnlock(userId: string, pinHash: string) {
  (await cookies()).set(COOKIE, await signUnlock(pinHash, userId, Date.now() + UNLOCK_MS), SECURE);
}

export async function clearUnlock() {
  (await cookies()).delete(COOKIE);
}

// Lupa password sekaligus belum memasukkan PIN: link di email sudah membuktikan pemiliknya, jadi password boleh
// diganti tanpa PIN. Buktinya ditandatangani dengan hash PIN, supaya tidak bisa dikarang di browser.
const recoveryOf = (userId: string) => `recovery:${userId}`;

const pinHashOf = async (userId: string) =>
  (await getDb().pin.findUnique({ where: { userId }, select: { hash: true } }))?.hash;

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
