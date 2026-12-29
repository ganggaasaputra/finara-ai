"use client";

import { useState, useTransition } from "react";
import { AiLoading } from "@/components/ai-loading";
import { FinaraBot } from "@/components/finara-bot";
import { Alert } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { useT } from "@/lib/i18n/provider";
import { startCheckup } from "./actions";

/** Ajakan membuat cek minggu ini. Setelah selesai, halamannya diganti hasilnya oleh server. */
export function CheckupButton() {
  const t = useT();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const run = () => {
    setError("");
    start(async () => {
      const result = await attempt(startCheckup(), t);
      if (result.error) setError(result.error);
    });
  };
  if (pending) return <AiLoading>{t("Membaca catatanmu seminggu ini")}</AiLoading>;
  return (
    <div className="flex flex-col items-center text-center">
      <FinaraBot size={64} />
      <h2 className="mt-3 font-display text-lg font-semibold">{t("Cek minggu ini sudah siap")}</h2>
      <p className="mt-1 max-w-sm text-pretty text-sm text-muted">{t("Finara merangkum tujuh hari terakhir dan memberi satu saran untuk minggu depan.")}</p>
      {error && (
        <div className="mt-4 w-full max-w-sm text-left">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      <button type="button" onClick={run} className="btn btn-primary mt-5">
        {error ? t("Coba lagi") : t("Cek keuanganku")}
      </button>
    </div>
  );
}
