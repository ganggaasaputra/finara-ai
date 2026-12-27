import { SUPABASE_KEY, SUPABASE_URL } from "./config";

/**
 * Ubah akun Supabase milik pemegang token. Untuk aplikasi HP, yang sesinya disimpan di HP dan bukan di cookie.
 * Hasilnya null bila berhasil, atau kode kesalahan dari Supabase.
 */
export async function updateTokenUser(token: string, change: { password: string } | { data: { full_name: string } }): Promise<string | null> {
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      method: "PUT",
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(change),
      cache: "no-store",
    });
    if (response.ok) return null;
    const body = (await response.json().catch(() => null)) as { error_code?: string; code?: string | number } | null;
    return body?.error_code ?? String(body?.code ?? response.status);
  } catch {
    return "unreachable";
  }
}
