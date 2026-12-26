import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

const DEV = process.env.NODE_ENV === "development";

/**
 * Daftar sumber yang boleh dipakai halaman. Skrip hanya jalan bila membawa `nonce` acak milik permintaan ini,
 * jadi skrip yang berhasil disisipkan orang lain tetap ditolak browser.
 */
function contentSecurityPolicy(nonce: string) {
  return [
    "default-src 'self'",
    // React butuh eval hanya saat pengembangan.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${DEV ? " 'unsafe-eval'" : ""}`,
    // Lebar grafik dan jeda animasi ditulis sebagai atribut style.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    `connect-src 'self'${DEV ? " ws: wss:" : ""}`,
    // public/sw.js, untuk halaman "tidak ada koneksi".
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    // Tombol Google berpindah lewat Supabase ke halaman masuk Google.
    `form-action 'self' ${new URL(SUPABASE_URL).origin} https://accounts.google.com`,
    "frame-ancestors 'self'",
  ].join("; ");
}

// Me-refresh sesi Supabase, mengarahkan tamu ke /login, dan memasang aturan keamanan halaman.
export async function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const csp = contentSecurityPolicy(nonce);

  // Next.js membaca nonce dari header ini, lalu memasangnya ke semua skripnya sendiri.
  const forward = () => {
    const headers = new Headers(request.headers);
    headers.set("x-nonce", nonce);
    headers.set("Content-Security-Policy", csp);
    const next = NextResponse.next({ request: { headers } });
    next.headers.set("Content-Security-Policy", csp);
    return next;
  };
  let response = forward();

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookieOptions: SESSION_COOKIE,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list, headers) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = forward();
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        // Jawaban yang membawa sesi baru tidak boleh disimpan cache mana pun.
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  const { pathname } = request.nextUrl;
  const isPublic =
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/auth") ||
    pathname === "/privacy" ||
    // Dipanggil penjadwal tanpa sesi login; dijaga sendiri oleh CRON_SECRET di route-nya.
    pathname.startsWith("/api/cron") ||
    // Dipanggil aplikasi HP tanpa cookie; token login dan PIN-nya diperiksa sendiri di src/lib/mobile-api.ts.
    pathname.startsWith("/api/mobile/");

  const redirectTo = (path: string) => {
    const redirect = NextResponse.redirect(new URL(path, request.url));
    // Sesi yang baru diperbarui harus ikut terbawa. Tanpa ini pengguna bisa tiba-tiba keluar sendiri.
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  };

  // Hanya pembukaan halaman yang diarahkan. Server Action dan /api/chat (POST) memeriksa sesinya sendiri
  // dan menjawab dengan benar; dialihkan dari sini, jawabannya jadi tidak terbaca oleh halaman.
  if (!data.user && !isPublic && (request.method === "GET" || request.method === "HEAD")) {
    // Pengunjung baru melihat onboarding dulu; yang sudah pernah, langsung ke halaman masuk.
    return redirectTo(request.cookies.has("onboarded") ? "/login" : "/onboarding");
  }
  if (data.user && (pathname === "/login" || pathname === "/signup")) return redirectTo("/dashboard");
  return response;
}

// Yang dilewati hanya berkas statis. Empat yang ditulis lengkap dibaca browser dan Android tanpa sesi login.
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest\\.webmanifest$|sw\\.js$|offline\\.html$|\\.well-known/assetlinks\\.json$|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
