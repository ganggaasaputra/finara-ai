import type { NextConfig } from "next";

// Berlaku untuk semua jawaban, termasuk gambar. Content-Security-Policy dipasang di src/proxy.ts karena isinya berbeda tiap permintaan.
const SECURITY_HEADERS = [
  // Browser tidak boleh menebak jenis berkas sendiri.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Situs lain tidak bisa memasang aplikasi ini di dalam bingkai untuk menjebak klik.
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // Situs lain hanya tahu alamat depannya, bukan halaman yang sedang dibuka.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Hanya kamera (scan struk) dan mikrofon (pesan suara) yang dipakai.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [
    { source: "/:path*", headers: SECURITY_HEADERS },
    // Logo dan gambar robot jarang berubah, jadi cukup diunduh sekali sebulan.
    { source: "/:folder(brands|logo)/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] },
  ],
  // Alamat laporan yang lama.
  redirects: () => [{ source: "/account/export", destination: "/report", permanent: false }],
  // Foto struk (sudah diperkecil di browser) dikirim lewat server action. Vercel menolak kiriman di atas 4,5 MB.
  experimental: {
    serverActions: { bodySizeLimit: "4mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
