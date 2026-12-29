import { answerChat } from "@/lib/ai/answer";
import { chatHistory } from "@/lib/ai/chat-history";
import { chatIdeas } from "@/lib/finance/insight";
import { monthOverview } from "@/lib/finance/overview";
import { mobileRoute, readBody, reply } from "@/lib/mobile-api";

// Percakapan yang sedang berjalan, dan mengirim pesan.
//   GET  /api/mobile/chat
//   POST /api/mobile/chat  { "message": "..." }  ->  { "reply": "..." }

export const GET = mobileRoute(async ({ user, db, t, locale }) => {
  const { messages } = await chatHistory(db, user.id, locale);
  // Contoh pertanyaan hanya tampil di chat yang masih kosong.
  const ideas = messages.length > 0 ? [] : chatIdeas((await monthOverview(db, user.id)).facts, t);
  return reply({ messages, ideas });
});

export const POST = mobileRoute(async ({ user, request, t, locale }) => {
  const answer = await answerChat(user.id, await readBody(request), locale, t, true);
  return answer.error === undefined ? reply(answer) : reply({ error: answer.error }, answer.status);
});
