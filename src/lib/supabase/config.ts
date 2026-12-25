export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/**
 * Cookie sesi login. Tidak ada klien Supabase di browser, jadi JavaScript halaman tidak perlu membacanya:
 * httpOnly mencegah sesi dicuri lewat skrip, dan secure membuatnya hanya dikirim lewat HTTPS.
 */
export const SESSION_COOKIE = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
} as const;
