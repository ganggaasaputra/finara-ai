import { resetChat } from "@/lib/ai/answer";
import { mobileRoute, replyResult } from "@/lib/mobile-api";

// Mulai percakapan baru.
//   POST /api/mobile/chat/new

export const POST = mobileRoute(async ({ user, t }) => replyResult(await resetChat(user.id, t), t));
