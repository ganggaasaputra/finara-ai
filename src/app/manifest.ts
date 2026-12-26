import type { MetadataRoute } from "next";

/** Identitas Finara saat dipasang di HP: nama, ikon, dan warna layar pembukanya (sama dengan --hero-bg). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Finara AI",
    short_name: "Finara AI",
    description: "Catat uang dengan kalimat atau foto struk, lalu tanya asisten soal pengeluaranmu.",
    lang: "id",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#304ffe",
    theme_color: "#304ffe",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      // Latarnya penuh sampai pinggir, karena Android memotong sendiri bentuk ikonnya.
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
