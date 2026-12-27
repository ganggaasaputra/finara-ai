import { mobileRoute, readBody, reply } from "@/lib/mobile-api";
import { matchPin, mobileUnlock } from "@/lib/pin-lock";

// Buka kunci PIN dari aplikasi HP. Batas percobaannya dihitung bersama dengan versi web.
//   POST /api/mobile/unlock   { "pin": "1234" }  ->  { "token": "...", "expiresAt": 1767000000000 }

export const POST = mobileRoute(
  async ({ user, request, t }) => {
    const match = await matchPin(user.id, (await readBody(request)).pin, t);
    // Belum punya PIN, atau PIN-nya baru saja dihapus: tidak ada yang perlu dibuka.
    if (!match) return reply({ token: null, expiresAt: null });
    if ("error" in match) return reply({ error: match.error }, 400);
    return reply(await mobileUnlock(user.id, match.hash));
  },
  { beforePin: true },
);
