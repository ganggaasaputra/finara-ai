import { NextResponse } from "next/server";
import { grantRecovery } from "@/lib/pin-lock";
import { createSupabaseServer } from "@/lib/supabase/server";

// Link "lupa password" dari email mendarat di sini dengan ?code=...; setelah jadi sesi, user mengisi password baru.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createSupabaseServer();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      await grantRecovery(data.user.id);
      return NextResponse.redirect(`${origin}/reset-password`);
    }
  }

  return NextResponse.redirect(`${origin}/forgot-password?error=link`);
}
