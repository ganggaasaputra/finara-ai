"use client";

import { useRef, useState, useTransition } from "react";
import { ImportIcon } from "@/components/feature-icons";
import Link from "@/components/link";
import { Alert, CameraIcon, ChevronIcon } from "@/components/ui";
import type { ScanResult } from "@/lib/finance/receipt";
import { scanReceipt } from "./receipt-actions";
import { ReceiptScanner } from "./receipt-scanner";
import { sendReceipt, shrink, unreadable } from "./receipt-photo";
import { useT } from "@/lib/i18n/provider";

const button = "btn btn-quiet w-full rounded-2xl!";

/** Kotak scan struk di halaman Transaksi. HP: layar kamera yang sama dengan tombol scan di menu bawah. Layar lebar: pilih berkas foto. */
export function ReceiptUpload() {
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [pending, start] = useTransition();

  function onPick(file: File | undefined) {
    if (!file) return;
    setResult(null);
    start(async () => {
      const photo = await shrink(file).catch(() => null);
      setResult(photo ? await sendReceipt(photo, scanReceipt, t) : unreadable(t));
      if (inputRef.current) inputRef.current.value = "";
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-accent/40 bg-accent-soft/60 px-5 py-7 text-center">
        <span aria-hidden="true" className="grid h-16 w-16 place-items-center rounded-2xl bg-accent-soft text-accent">
          <CameraIcon width={30} height={30} />
        </span>
        <div>
          <p className="font-display text-lg font-semibold">{t("Scan struk")}</p>
          <p className="mt-1 text-sm text-muted">{t("Pakai AI untuk membaca nominal dan toko dari struk secara otomatis")}</p>
        </div>
        <ReceiptScanner icon={<CameraIcon width={20} height={20} />} label={t("Scan struk")} scan={scanReceipt} className={`${button} active:scale-98! md:hidden!`} />
        <label
          className={`${button} max-md:hidden! focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent ${
            pending ? "pointer-events-none opacity-60" : "cursor-pointer"
          }`}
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
      {result && (
        <Alert tone={result.ok ? "success" : "error"}>
          <span>
            {result.message}{" "}
            {result.id && (
              <Link href={`/transactions?ubah=${result.id}#riwayat`} className="font-semibold underline underline-offset-2">
                {t("Ubah")}
              </Link>
            )}
          </span>
        </Alert>
      )}
      <p className="text-xs text-muted">{t("Foto dikirim ke Google Gemini untuk dibaca dan tidak disimpan di aplikasi ini.")}</p>
      <Link href="/transactions/import" className="-mx-2 mt-1 flex items-center gap-3 rounded-2xl px-2 py-1.5 transition hover:bg-accent-soft/40 active:bg-accent-soft/60">
        <ImportIcon width={28} height={28} className="shrink-0 text-accent" />
        <span className="min-w-0 flex-1">
          <span className="block font-display text-sm font-semibold md:text-base">{t("Impor mutasi")}</span>
          <span className="block text-pretty text-xs text-muted">{t("Banyak transaksi sekaligus dari e-statement")}</span>
        </span>
        <ChevronIcon className="shrink-0 text-muted" />
      </Link>
    </div>
  );
}
