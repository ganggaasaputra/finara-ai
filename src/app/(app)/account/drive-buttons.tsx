"use client";

import { useState, useTransition } from "react";
import { Spinner } from "@/components/form";
import { AutoHide } from "@/components/timed-alert";
import { CheckIcon } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import type { RestoreCounts } from "@/lib/finance/restore";
import { INTL_TAG } from "@/lib/i18n/config";
import { useLocale, useT } from "@/lib/i18n/provider";
import type { T } from "@/lib/i18n/translate";
import { backupToDrive, disconnectDrive, previewDriveRestore, restoreFromDrive } from "./actions";

type Props = {
  available: boolean;
  connected: boolean;
  email: string | null;
  /** ISO waktu backup terakhir, atau null bila belum pernah. */
  lastBackupAt: string | null;
};

type Busy = "backup" | "disconnect" | "check" | "restore";
type Plan = { counts: RestoreCounts; backupAt: string };

/** "12 transaksi, 2 kategori" dari angka yang tidak nol. */
function describe(c: RestoreCounts, t: T) {
  const parts = [
    c.transactions > 0 && t("{count} transaksi", { count: c.transactions }),
    c.categories > 0 && t("{count} kategori", { count: c.categories }),
    c.accounts > 0 && t("{count} akun", { count: c.accounts }),
    c.budgets > 0 && t("{count} budget", { count: c.budgets }),
    c.goals > 0 && t("{count} target", { count: c.goals }),
    c.savings > 0 && t("{count} tabungan", { count: c.savings }),
    c.bills > 0 && t("{count} tagihan", { count: c.bills }),
  ];
  return parts.filter(Boolean).join(", ");
}

/** Tombol di kartu Google Drive: sambungkan, backup sekarang, pulihkan, dan putuskan. */
export function DriveButtons({ available, connected, email, lastBackupAt }: Props) {
  const t = useT();
  const tag = INTL_TAG[useLocale()];
  const [last, setLast] = useState(lastBackupAt);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [busy, setBusy] = useState<Busy | null>(null);
  const [pending, start] = useTransition();

  const stamp = (iso: string) =>
    new Intl.DateTimeFormat(tag, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(iso));

  function run(kind: Busy) {
    setBusy(kind);
    setMessage(null);
    if (kind !== "restore") setPlan(null);
    start(async () => {
      if (kind === "backup") {
        const res = await attempt(backupToDrive(), t);
        if (res.error) setMessage({ tone: "error", text: res.error });
        else if (res.at) {
          setLast(res.at);
          setMessage({ tone: "ok", text: t("Backup tersimpan di Google Drive.") });
        }
      } else if (kind === "disconnect") {
        const res = await attempt(disconnectDrive(), t);
        if (res.error) setMessage({ tone: "error", text: res.error });
      } else if (kind === "check") {
        const res = await attempt(previewDriveRestore(), t);
        if (res.error || !res.counts) setMessage({ tone: "error", text: res.error ?? t("Belum bisa memeriksa backup. Coba lagi.") });
        else if (!describe(res.counts, t)) setMessage({ tone: "ok", text: t("Semua data di backup sudah ada di aplikasi. Tidak ada yang perlu dipulihkan.") });
        else setPlan({ counts: res.counts, backupAt: res.backupAt ?? "" });
      } else {
        const res = await attempt(restoreFromDrive(), t);
        setPlan(null);
        if (res.error || !res.counts) setMessage({ tone: "error", text: res.error ?? t("Pemulihan belum berhasil. Coba lagi.") });
        else setMessage({ tone: "ok", text: t("Selesai. Ditambahkan: {items}.", { items: describe(res.counts, t) || "0" }) });
      }
      setBusy(null);
    });
  }

  if (!available) {
    return <p className="text-xs text-muted">{t("Backup ke Google Drive belum diaktifkan di server ini.")}</p>;
  }

  const notice =
    message?.tone === "error" ? (
      <p role="alert" className="rise mt-2 text-xs text-over">
        {message.text}
      </p>
    ) : message ? (
      <AutoHide onHide={() => setMessage(null)}>
        <p role="status" className="rise flex items-center gap-1.5 pt-2 text-xs text-gain">
          <CheckIcon width={14} height={14} />
          {message.text}
        </p>
      </AutoHide>
    ) : null;

  if (!connected) {
    return (
      <>
        <a href="/api/drive/connect" className="btn btn-primary w-full">
          {t("Sambungkan Google Drive")}
        </a>
        {/* Sambungan yang izinnya tidak berlaku dihapus saat dipakai, jadi alasannya harus tampil di sini juga. */}
        {notice}
        <p className="mt-3 text-xs text-muted">{t("Aplikasi hanya bisa membuka file backup yang ia buat sendiri, bukan isi Drive-mu yang lain.")}</p>
      </>
    );
  }

  return (
    <>
      <div className="rounded-2xl bg-paper p-3 text-xs">
        {/* Kalau tidak muat sebaris, label status naik ke atas email, jadi email tetap terbaca utuh. */}
        <div className="flex flex-wrap-reverse items-center justify-between gap-x-3 gap-y-1.5">
          <span className="break-all font-medium">{email ?? "Google Drive"}</span>
          <span className="shrink-0 rounded-full bg-gain-soft px-2.5 py-1 font-semibold text-gain">{t("Tersambung")}</span>
        </div>
        <p className="mt-1.5 text-muted">
          {last ? t("Backup terakhir: {time}", { time: stamp(last) }) : t("Belum ada backup sejak disambungkan.")}
        </p>
      </div>

      {/* Berdampingan kalau muat; di kartu sempit bersusun, supaya teks tombol tidak mentok ke tepi. */}
      <div className="mt-3 flex flex-wrap gap-3">
        <button type="button" onClick={() => run("backup")} disabled={pending} className="btn btn-primary flex-auto">
          {busy === "backup" ? (
            <>
              <Spinner />
              {t("Menyimpan")}
            </>
          ) : (
            t("Backup sekarang")
          )}
        </button>
        <button type="button" onClick={() => run("check")} disabled={pending} className="btn btn-quiet flex-auto">
          {busy === "check" ? (
            <>
              <Spinner />
              {t("Memeriksa")}
            </>
          ) : (
            t("Pulihkan")
          )}
        </button>
      </div>

      {plan && (
        <div role="group" aria-label={t("Pulihkan dari backup")} className="rise mt-3 rounded-2xl bg-paper p-4 text-sm">
          <p className="font-semibold">{t("Backup tanggal {time}", { time: plan.backupAt ? stamp(plan.backupAt) : "-" })}</p>
          <p className="mt-1">{t("Belum ada di aplikasi: {items}.", { items: describe(plan.counts, t) })}</p>
          <p className="mt-2 text-xs text-muted">{t("Pulihkan hanya menambah data. Data yang ada sekarang tidak diubah atau dihapus.")}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" onClick={() => run("restore")} disabled={pending} className="btn btn-primary flex-auto">
              {busy === "restore" ? (
                <>
                  <Spinner />
                  {t("Memulihkan")}
                </>
              ) : (
                t("Pulihkan sekarang")
              )}
            </button>
            <button type="button" onClick={() => setPlan(null)} disabled={pending} className="btn btn-quiet flex-auto">
              {t("Batal")}
            </button>
          </div>
        </div>
      )}

      <button type="button" onClick={() => run("disconnect")} disabled={pending} className="-mb-2 mt-2 w-full rounded-full py-2 text-xs font-semibold text-muted transition hover:text-over active:scale-95 disabled:opacity-50">
        {busy === "disconnect" ? <Spinner /> : t("Putuskan Google Drive")}
      </button>

      {notice}
    </>
  );
}
