import { storePreference } from "@/lib/account";
import { mobileRoute, readBody, replyResult } from "@/lib/mobile-api";

// Ubah satu saklar pengingat.
//   PATCH /api/mobile/account/preferences  { "emailBills": true }  atau  { "budgetAlerts": false }

export const PATCH = mobileRoute(async ({ user, request, locale, t }) => replyResult(await storePreference(user.id, await readBody(request), locale, t), t));
