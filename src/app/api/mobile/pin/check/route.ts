import { mobileRoute, readBody, replyResult } from "@/lib/mobile-api";
import { matchPin } from "@/lib/pin-lock";

// Langkah pertama mengubah PIN atau password. Penyimpanannya tetap memeriksa PIN lagi, jadi langkah ini tidak bisa dilewati.
//   POST /api/mobile/pin/check  { "pin": "1234" }

export const POST = mobileRoute(async ({ user, request, t }) => {
  const match = await matchPin(user.id, (await readBody(request)).pin, t);
  return replyResult(match && "error" in match ? { error: match.error } : {}, t);
});
