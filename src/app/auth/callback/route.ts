import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";

// Google mengarahkan user ke sini dengan ?code=...; kode ditukar menjadi sesi (PKCE).
export async function GET(request: Request) {
  const t = await getT();
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createSupabaseServer();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Di balik proxy/CDN, alamat asli ada di x-forwarded-host.
      const forwardedHost = request.headers.get("x-forwarded-host");
      const base =
        process.env.NODE_ENV !== "development" && forwardedHost ? `https://${forwardedHost}` : origin;
      return NextResponse.redirect(`${base}/dashboard`);
    }
  }

  const msg = encodeURIComponent(t("Masuk dengan Google gagal. Coba lagi."));
  return NextResponse.redirect(`${origin}/login?error=${msg}`);
}
