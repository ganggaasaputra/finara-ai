import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SESSION_COOKIE, SUPABASE_KEY, SUPABASE_URL } from "./config";

export async function createSupabaseServer() {
  const cookieStore = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookieOptions: SESSION_COOKIE,
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Dipanggil dari Server Component: abaikan, proxy.ts yang me-refresh sesi.
        }
      },
    },
  });
}

/** Ganti nama di akun Supabase milik sesi di browser ini. */
export async function renameSessionUser(fullName: string) {
  const supabase = await createSupabaseServer();
  await supabase.auth.updateUser({ data: { full_name: fullName } });
}
