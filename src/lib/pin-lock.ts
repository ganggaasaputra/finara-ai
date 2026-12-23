import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import { checkUnlock, signUnlock } from "@/lib/pin-crypto";

const COOKIE = "unlocked";
const UNLOCK_MS = 60 * 60 * 1000;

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
  (await cookies()).set(COOKIE, await signUnlock(pinHash, userId, Date.now() + UNLOCK_MS), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
}

export async function clearUnlock() {
  (await cookies()).delete(COOKIE);
}
