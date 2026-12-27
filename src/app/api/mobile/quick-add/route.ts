import { recordSentence } from "@/lib/finance/quick-add";
import { mobileRoute, readBody, replyResult } from "@/lib/mobile-api";

// Catat dengan kalimat.
//   POST /api/mobile/quick-add  { "text": "makan siang 25 ribu" }

export const POST = mobileRoute(async ({ user, request, t }) => replyResult(await recordSentence(user.id, (await readBody(request)).text, t), t));
