import { mobileRoute, readBody, reply } from "@/lib/mobile-api";
import { hasPin, isPin, matchPin, mobileUnlock, storePin } from "@/lib/pin-lock";

// Buat atau ubah PIN. Yang sudah punya PIN wajib menyertakan PIN lamanya.
//   PUT /api/mobile/pin  { "pin": "1234", "oldPin": "0000" }  ->  { "token": "...", "expiresAt": 1767000000000 }

export const PUT = mobileRoute(async ({ user, request, t }) => {
  const { pin, oldPin } = await readBody(request);
  if (!isPin(pin)) return reply({ error: t("PIN harus 4 angka.") }, 400);
  if (await hasPin(user.id)) {
    const match = await matchPin(user.id, oldPin, t);
    if (match && "error" in match) return reply({ error: match.error, wrongPin: true }, 400);
  }
  const hash = await storePin(user.id, pin);
  if (!hash) return reply({ error: t("PIN belum bisa disimpan. Coba lagi.") }, 500);
  // Yang baru membuat PIN tidak perlu langsung memasukkannya lagi.
  return reply(await mobileUnlock(user.id, hash));
});
