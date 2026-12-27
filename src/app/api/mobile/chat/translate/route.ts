import { translateNext } from "@/lib/ai/chat-history";
import { mobileRoute, reply } from "@/lib/mobile-api";

// Terjemahkan sebagian pesan chat yang masih berbahasa lain. Diulang selama `more` benar.
//   POST /api/mobile/chat/translate  ->  { items: { <id pesan>: "..." }, more }

export const POST = mobileRoute(async ({ user, db, t, locale }) => {
  try {
    const result = await translateNext(db, user.id, locale);
    return result ? reply(result) : reply({ error: t("Batas terjemahan chat hari ini tercapai.") }, 429);
  } catch (e) {
    console.error("mobile chat translate error", e);
    return reply({ error: t("Chat lama belum bisa diterjemahkan.") }, 503);
  }
});
