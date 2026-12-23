import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";

// Link "lupa password" dari email mendarat di sini dengan ?code=...; setelah jadi sesi, user mengisi password baru.
export async function GET(request: Request) {
  const t = await getT();
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createSupabaseServer();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/reset-password`);
  }

  const msg = encodeURIComponent(
    t("Link tidak berlaku. Minta link baru, lalu buka di browser yang sama dengan saat memintanya."),
  );
  return NextResponse.redirect(`${origin}/forgot-password?error=${msg}`);
}
