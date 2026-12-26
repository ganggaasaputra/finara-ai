"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Warna bilah status HP, disamakan dengan bagian teratas halamannya. */
const STATUS_BAR = { home: "#2b53fe", light: "#cfe5fa", dark: "#0d2749" };

/** Keperluan Finara saat dipasang di HP: halaman "tidak ada koneksi" (public/sw.js) dan warna bilah status. */
export function InstalledApp() {
  const onHome = usePathname() === "/dashboard";

  useEffect(() => {
    // Hanya di situs yang sudah jadi. Kalau gagal dipasang, Finara tetap berjalan seperti biasa.
    if (process.env.NODE_ENV === "production") navigator.serviceWorker?.register("/sw.js", { updateViaCache: "none" }).catch(() => {});
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    function paint() {
      let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
      if (!meta) {
        meta = document.createElement("meta");
        meta.name = "theme-color";
        document.head.append(meta);
      }
      meta.content = STATUS_BAR[onHome ? "home" : root.dataset.theme === "dark" ? "dark" : "light"];
    }
    paint();
    const observer = new MutationObserver(paint);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, [onHome]);

  return null;
}
