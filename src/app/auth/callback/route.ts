import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";

const NEW_ACCOUNT_MS = 10 * 60 * 1000;

/**
 * Login Google pertama sekaligus membuat akun, jadi lanjutkan ke data diri seperti pendaftaran lewat email.
 * Hanya untuk akun yang baru dibuat: yang melewati data diri tidak ditanya lagi di login berikutnya.
 */
async function needsSetup(user: { id: string; created_at: string }) {
  if (Date.now() - Date.parse(user.created_at) > NEW_ACCOUNT_MS) return false;
  try {
    return !(await getDb().profile.findUnique({ where: { userId: user.id }, select: { userId: true } }));
  } catch {
    // Data diri tidak wajib; jangan sampai menggagalkan login.
    return false;
  }
}

// Google mengarahkan user ke sini dengan ?code=...; kode ditukar menjadi sesi (PKCE).
export async function GET(request: Request) {
  const t = await getT();
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createSupabaseServer();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Di balik proxy/CDN, alamat asli ada di x-forwarded-host.
      const forwardedHost = request.headers.get("x-forwarded-host");
      const base =
        process.env.NODE_ENV !== "development" && forwardedHost ? `https://${forwardedHost}` : origin;
      return NextResponse.redirect(`${base}${(await needsSetup(data.user)) ? "/setup" : "/dashboard"}`);
    }
  }

  const msg = encodeURIComponent(t("Masuk dengan Google gagal. Coba lagi."));
  return NextResponse.redirect(`${origin}/login?error=${msg}`);
}
