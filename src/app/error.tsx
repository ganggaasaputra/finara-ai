"use client";

import { useEffect } from "react";
import { useT } from "@/lib/i18n/provider";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useT();
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-4 px-5 py-12">
      <h1 className="text-xl font-extrabold tracking-tight">{t("Halaman tidak bisa dimuat")}</h1>
      <p className="rounded-[10px] bg-over-soft px-3.5 py-3 text-sm text-over">
        {t("Penyebab paling umum: koneksi database gagal. Periksa DATABASE_URL di .env.local (password database harus benar), lalu jalankan ulang npm run dev.")}
      </p>
      <p className="text-xs text-muted">{t("Kode error: {code}", { code: error.digest ?? t("tidak ada") })}</p>
      <button onClick={reset} className="btn btn-primary w-fit">
        {t("Coba lagi")}
      </button>
    </main>
  );
}
