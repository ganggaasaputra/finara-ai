import Link from "@/components/link";
import { CloudIcon, DatabaseIcon, DownloadIcon, FileTextIcon } from "@/components/ui";
import { getT } from "@/lib/i18n/server";
import { DriveButtons } from "./drive-buttons";

const tile =
  "group flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface px-3 py-5 text-sm font-semibold transition duration-200 hover:border-accent hover:bg-accent-soft active:scale-[0.97]";

/** Kartu "Ekspor data": unduh CSV, atau buka laporan bulanan untuk disimpan sebagai PDF. */
export async function ExportSection() {
  const t = await getT();
  return (
    <section aria-labelledby="export-title" className="card p-4">
      <h2 id="export-title" className="flex items-center gap-2.5 px-1 pb-3 pt-0.5 text-sm font-semibold">
        <DownloadIcon width={20} height={20} className="text-accent" />
        {t("Ekspor data")}
      </h2>
      <div className="grid grid-cols-2 gap-3">
        {/* Link biasa (bukan next/link): ini unduhan file, bukan perpindahan halaman. */}
        <a href="/api/export/csv" download className={tile}>
          <FileTextIcon width={28} height={28} className="text-muted transition-colors group-hover:text-accent" />
          {t("Export CSV")}
        </a>
        <Link href="/account/export" className={tile}>
          <FileTextIcon width={28} height={28} className="text-muted transition-colors group-hover:text-accent" />
          {t("Export PDF")}
        </Link>
      </div>
      <p className="mt-3 px-1 text-xs text-muted">{t("Unduh data transaksimu untuk arsip atau dibuka di aplikasi lain.")}</p>
    </section>
  );
}

type DriveProps = { available: boolean; link: { email: string | null; lastBackupAt: Date | null } | null };

/** Kartu "Cadangan": sambungkan Google Drive dan simpan backup data keuangan ke sana. */
export async function DriveSection({ available, link }: DriveProps) {
  const t = await getT();
  return (
    <section aria-labelledby="drive-title" className="card p-4">
      <h2 id="drive-title" className="flex items-center gap-2.5 px-1 pb-3 pt-0.5 text-sm font-semibold">
        <CloudIcon width={20} height={20} className="text-accent" />
        {t("Cadangan")}
      </h2>
      <div className="rounded-2xl border border-line p-4">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
            <DatabaseIcon width={22} height={22} />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">{t("Backup Google Drive")}</p>
            <p className="text-xs text-muted">{t("Data keuanganmu disimpan sebagai satu file JSON.")}</p>
          </div>
        </div>
        <div className="mt-4">
          <DriveButtons
            available={available}
            connected={Boolean(link)}
            email={link?.email ?? null}
            lastBackupAt={link?.lastBackupAt?.toISOString() ?? null}
          />
        </div>
      </div>
    </section>
  );
}
