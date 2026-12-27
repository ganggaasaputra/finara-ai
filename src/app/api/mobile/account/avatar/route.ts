import { storeAvatar } from "@/lib/account";
import { mobileRoute, readBody, replyResult } from "@/lib/mobile-api";

// Simpan foto profil: JPEG kecil sebagai data URL.
//   PUT /api/mobile/account/avatar  { "image": "data:image/jpeg;base64,..." }

export const PUT = mobileRoute(async ({ user, request, t }) => replyResult(await storeAvatar(user.id, (await readBody(request)).image, t), t));
