import { createClient } from "@supabase/supabase-js";
import { isMobileLocked } from "@/lib/pin-lock";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

// Pintu untuk aplikasi HP. Tidak memakai cookie:
//   Authorization: Bearer <token login Supabase>
//   X-Unlock: <token dari /api/mobile/unlock>, hanya bila pengguna memasang PIN
// Jawaban 401 berarti harus masuk lagi, dan 423 berarti PIN harus dimasukkan dulu.

type MobileUser = { id: string; lastSignInAt: string };
type Handler = (user: MobileUser, request: Request) => Promise<Response>;

/** Data pribadi: jangan disimpan cache mana pun. */
export const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Pemilik token, diperiksa langsung ke Supabase. "invalid" berarti tokennya ditolak, "down" berarti Supabase tidak bisa ditanya. */
async function tokenOwner(token: string): Promise<MobileUser | "invalid" | "down"> {
  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const { data, error } = await supabase.auth.getUser(token);
  if (data.user) return { id: data.user.id, lastSignInAt: data.user.last_sign_in_at ?? "" };
  const status = error?.status ?? 0;
  return status >= 400 && status < 500 && status !== 429 ? "invalid" : "down";
}

/** Jalankan `handler` hanya untuk pemilik token yang sah dan sudah memasukkan PIN. `beforePin` khusus untuk layar PIN sendiri. */
export function mobileRoute(handler: Handler, { beforePin = false } = {}) {
  return async (request: Request) => {
    try {
      const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
      const user = token ? await tokenOwner(token) : "invalid";
      if (user === "invalid") return reply({ error: "Sesi berakhir. Masuk lagi." }, 401);
      if (user === "down") return reply({ error: "Server sedang tidak bisa dihubungi. Coba lagi sebentar." }, 503);
      if (!beforePin && (await isMobileLocked(user.id, user.lastSignInAt, request.headers.get("x-unlock")))) {
        return reply({ error: "Masukkan PIN dulu." }, 423);
      }
      return await handler(user, request);
    } catch (e) {
      console.error("mobile api error", new URL(request.url).pathname, e);
      return reply({ error: "Server sedang bermasalah. Coba lagi sebentar." }, 500);
    }
  };
}
