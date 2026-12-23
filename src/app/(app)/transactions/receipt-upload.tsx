"use client";

import { useRef, useState, useTransition } from "react";
import { CameraIcon } from "@/components/ui";
import { scanReceipt, type ScanResult } from "./receipt-actions";
import { shrink } from "./shrink-image";
import { useT } from "@/lib/i18n/provider";

export function ReceiptUpload() {
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [pending, start] = useTransition();

  function onPick(file: File | undefined) {
    if (!file) return;
    setResult(null);
    start(async () => {
      try {
        const blob = await shrink(file);
        const fd = new FormData();
        fd.append("receipt", new File([blob], "struk.jpg", { type: "image/jpeg" }));
        setResult(await scanReceipt(fd));
      } catch {
        setResult({ ok: false, message: t("Foto tidak bisa dibaca. Coba ambil ulang dengan cahaya yang cukup.") });
      } finally {
        if (inputRef.current) inputRef.current.value = "";
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-[#a5b0ff] bg-accent-soft px-5 py-7 text-center dark:border-[#4a5bd6]">
        <span aria-hidden="true" className="grid h-16 w-16 place-items-center rounded-2xl bg-[#dfe3ff] text-accent-content dark:bg-[#2b3a96]">
          <CameraIcon width={30} height={30} />
        </span>
        <div>
          <p className="font-display text-lg font-semibold">{t("Scan struk")}</p>
          <p className="mt-1 text-sm text-muted">{t("Pakai AI untuk membaca nominal dan toko dari struk secara otomatis")}</p>
        </div>
        <label
          className={`btn btn-quiet w-full focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent ${
            pending ? "pointer-events-none opacity-60" : "cursor-pointer"
          }`}
          style={{ background: "var(--surface)", borderRadius: 14 }}
        >
          <CameraIcon width={20} height={20} />
          {pending ? t("Membaca struk…") : t("Scan struk")}
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            capture="environment"
            disabled={pending}
            onChange={(e) => onPick(e.target.files?.[0])}
            className="sr-only"
          />
        </label>
      </div>
      <div aria-live="polite">
        {result && (
          <p
            className={`rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
              result.ok ? "bg-gain-soft text-gain" : "bg-over-soft text-over"
            }`}
          >
            {result.message}
          </p>
        )}
      </div>
      <p className="text-xs text-muted">{t("Foto dikirim ke Google Gemini untuk dibaca dan tidak disimpan di aplikasi ini.")}</p>
    </div>
  );
}
