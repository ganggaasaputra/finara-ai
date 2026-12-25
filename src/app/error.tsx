"use client";

import { useEffect, useLayoutEffect } from "react";
import Link from "@/components/link";
import { MessagePage } from "@/components/message-page";
import { useT } from "@/lib/i18n/provider";

/** Halaman gagal dimuat, misalnya database sedang tidak bisa dihubungi. `retry` mengambil ulang datanya dari server. */
export default function AppError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const t = useT();

  // Saat server gagal, React membangun ulang seluruh dokumen dan tanda dari skrip di layout ikut hilang:
  // mode gelap kembali terang dan layar pembuka berputar lagi menutupi pesan ini. Pasang lagi sebelum tampil.
  useLayoutEffect(() => {
    const { dataset } = document.documentElement;
    if (dataset.theme) return;
    dataset.splash = "off";
    try {
      dataset.theme = localStorage.getItem("theme") === "dark" ? "dark" : "light";
    } catch {}
  }, []);

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <MessagePage
      label={t("Ada gangguan")}
      title={t("Halaman tidak bisa dimuat")}
      text={t("Datanya belum bisa diambil. Coba lagi sebentar, atau periksa koneksi internetmu.")}
      // Kode ini dipakai untuk mencari penyebabnya di log server.
      note={error.digest && t("Kode error: {code}", { code: error.digest })}
      secondary={
        <Link href="/dashboard" className="btn btn-quiet">
          {t("Kembali ke Beranda")}
        </Link>
      }
    >
      <button type="button" onClick={() => retry()} className="btn btn-primary">
        {t("Coba lagi")}
      </button>
    </MessagePage>
  );
}
