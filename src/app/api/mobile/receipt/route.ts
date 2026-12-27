import { recordReceipt } from "@/lib/finance/receipt";
import { mobileRoute, replyResult } from "@/lib/mobile-api";

// Scan struk dari kamera HP. Fotonya tidak disimpan.
//   POST /api/mobile/receipt  (multipart, bagian "receipt" berisi JPEG, PNG, atau WebP)

export const POST = mobileRoute(async ({ user, request, t }) => {
  const form = await request.formData().catch(() => null);
  const { ok, message } = await recordReceipt(user.id, form?.get("receipt"), t);
  return replyResult(ok ? { ok: message } : { error: message }, t);
});
