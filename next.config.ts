import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Semua halaman bergantung pada sesi login, jadi dirender dinamis.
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
