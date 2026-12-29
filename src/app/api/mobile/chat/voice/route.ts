import { transcribeVoice } from "@/lib/ai/voice";
import { mobileRoute, reply } from "@/lib/mobile-api";

// Rekaman suara dari HP menjadi teks. Rekamannya tidak disimpan, dan teksnya dikirim lagi oleh aplikasi sebagai pesan biasa.
//   POST /api/mobile/chat/voice  (multipart, bagian "voice" berisi WAV atau AAC paling lama 1 menit)  ->  { "text": "..." }

export const POST = mobileRoute(async ({ user, request, t, locale }) => {
  const form = await request.formData().catch(() => null);
  const result = await transcribeVoice(user.id, form?.get("voice"), locale, t);
  return result.error === undefined ? reply(result) : reply({ error: result.error }, result.status);
});
