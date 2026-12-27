import { createClient } from "@supabase/supabase-js";
import { displayName } from "@/lib/auth";
import { getDb, type Db } from "@/lib/db";
import type { EntryResult } from "@/lib/finance/entry";
import { ensureDefaults } from "@/lib/finance/queries";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/server";
import { makeT, type T } from "@/lib/i18n/translate";
import { isMobileLocked } from "@/lib/pin-lock";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

// Pintu untuk aplikasi HP. Tidak memakai cookie:
//   Authorization: Bearer <token login Supabase>
//   X-Unlock: <token dari /api/mobile/unlock>, hanya bila pengguna memasang PIN
//   X-Locale: id atau en, bahasa untuk semua kalimat di jawabannya
// Jawaban 401 berarti harus masuk lagi, dan 423 berarti PIN harus dimasukkan dulu.

type MobileUser = { id: string; email: string; name: string; lastSignInAt: string };
type RouteContext = { params: Promise<{ id?: string }> };
type MobileRequest = {
  user: MobileUser;
  db: Db;
  t: T;
  locale: Locale;
  /** Token login pengguna, untuk mengubah akun Supabase-nya sendiri. */
  token: string;
  request: Request;
  /** Bagian [id] di alamatnya. Kosong bila alamatnya tidak punya. */
  id: string;
  query: URLSearchParams;
};
type Handler = (request: MobileRequest) => Promise<Response>;

/** Data pribadi: jangan disimpan cache mana pun. */
export const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Jawaban untuk hasil menyimpan. Isian yang ditolak dijawab 400, dan null berarti datanya tidak ditemukan. */
export function replyResult(result: EntryResult | null, t: T) {
  if (!result) return reply({ error: t("Datanya tidak ditemukan. Muat ulang, lalu coba lagi.") }, 404);
  return reply(result, result.error ? 400 : 200);
}

/** Isi permintaan sebagai objek. Yang bukan objek JSON dianggap kosong, lalu ditolak oleh pemeriksaan isiannya. */
export async function readBody(request: Request): Promise<Record<string, unknown>> {
  const body: unknown = await request.json().catch(() => null);
  return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
}

/** Pemilik token, diperiksa langsung ke Supabase. "invalid" berarti tokennya ditolak, "down" berarti Supabase tidak bisa ditanya. */
async function tokenOwner(token: string): Promise<MobileUser | "invalid" | "down"> {
  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const { data, error } = await supabase.auth.getUser(token);
  if (data.user) return { id: data.user.id, email: data.user.email ?? "", name: displayName(data.user), lastSignInAt: data.user.last_sign_in_at ?? "" };
  const status = error?.status ?? 0;
  return status >= 400 && status < 500 && status !== 429 ? "invalid" : "down";
}

/** Jalankan `handler` hanya untuk pemilik token yang sah dan sudah memasukkan PIN. `beforePin` khusus untuk layar PIN sendiri. */
export function mobileRoute(handler: Handler, { beforePin = false } = {}) {
  return async (request: Request, context?: RouteContext) => {
    const wanted = request.headers.get("x-locale");
    const locale = isLocale(wanted) ? wanted : DEFAULT_LOCALE;
    const t = makeT(dictionaryFor(locale));
    const url = new URL(request.url);
    try {
      const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1] ?? "";
      const user = token ? await tokenOwner(token) : "invalid";
      if (user === "invalid") return reply({ error: t("Sesi berakhir. Masuk lagi.") }, 401);
      if (user === "down") return reply({ error: t("Server sedang tidak bisa dihubungi. Coba lagi sebentar.") }, 503);
      const db = getDb();
      if (!beforePin) {
        if (await isMobileLocked(user.id, user.lastSignInAt, request.headers.get("x-unlock"))) return reply({ error: t("Masukkan PIN dulu.") }, 423);
        // Pengguna baru bisa saja belum pernah membuka Finara web, yang biasanya membuat dompet dan kategori awalnya.
        await ensureDefaults(db, user.id);
      }
      const id = (await context?.params)?.id ?? "";
      return await handler({ user, db, t, locale, token, request, id, query: url.searchParams });
    } catch (e) {
      console.error("mobile api error", url.pathname, e);
      return reply({ error: t("Server sedang bermasalah. Coba lagi sebentar.") }, 500);
    }
  };
}
