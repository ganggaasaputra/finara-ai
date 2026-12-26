import { DEFAULT_LOCALE } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/server";
import { makeT } from "@/lib/i18n/translate";
import { mobileRoute, reply } from "@/lib/mobile-api";
import { matchPin, mobileUnlock } from "@/lib/pin-lock";

// Buka kunci PIN dari aplikasi HP. Batas percobaannya dihitung bersama dengan versi web.
//   POST /api/mobile/unlock   { "pin": "1234" }  ->  { "token": "...", "expiresAt": 1767000000000 }

export const POST = mobileRoute(
  async (user, request) => {
    const body: unknown = await request.json().catch(() => null);
    const pin = body && typeof body === "object" && "pin" in body ? body.pin : null;
    const match = await matchPin(user.id, pin, makeT(dictionaryFor(DEFAULT_LOCALE)));
    // Belum punya PIN, atau PIN-nya baru saja dihapus: tidak ada yang perlu dibuka.
    if (!match) return reply({ token: null, expiresAt: null });
    if ("error" in match) return reply({ error: match.error }, 400);
    return reply(await mobileUnlock(user.id, match.hash));
  },
  { beforePin: true },
);
