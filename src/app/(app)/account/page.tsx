import type { Metadata } from "next";
import { BackLink } from "@/components/back";
import Link from "@/components/link";
import { UrlAlert } from "@/components/timed-alert";
import { ChevronIcon, TagIcon, UserIcon } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { emailConfigured } from "@/lib/email";
import { driveConfigured } from "@/lib/google-drive";
import { version } from "../../../../package.json";
import { signOut } from "../../login/actions";
import { Avatar } from "./avatar";
import { DriveSection, ExportSection } from "./data-section";
import { PreferencesSection } from "./preferences-section";
import { SecuritySection } from "./security-section";
import { getT } from "@/lib/i18n/server";
import { tr } from "@/lib/i18n/translate";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Profil") };
}

// Latar ikon tetap terang di kedua mode, seperti template.
const LINKS = [
  { href: "/account/profile", label: tr("Data diri"), Icon: UserIcon, tone: "bg-[#eaebff] text-[#304ffe] dark:bg-[#1e2969] dark:text-[#8c9eff]" },
  { href: "/account/categories", label: tr("Kategori kustom"), Icon: TagIcon, tone: "bg-[#e8f5e9] text-[#2e7d32] dark:bg-[#284a2a] dark:text-[#66bb6a]" },
];

const FOOTER_LINKS = [
  { href: "/account/terms", label: tr("Syarat") },
  { href: "/account/privacy", label: tr("Privasi") },
  { href: "/account/faq", label: tr("Bantuan") },
];

const badge = "grid h-10 w-10 place-items-center rounded-full";

/** Hasil dari alur sambung Google Drive, dikirim lewat ?drive= oleh route callback. */
const DRIVE_NOTICES = {
  connected: { tone: "success", text: tr("Google Drive tersambung. Tekan Backup sekarang untuk menyimpan data.") },
  denied: { tone: "warning", text: tr("Izin Google Drive tidak diberikan, jadi belum tersambung.") },
  failed: { tone: "error", text: tr("Belum bisa menyambungkan Google Drive. Coba lagi.") },
  unavailable: { tone: "error", text: tr("Backup ke Google Drive belum diaktifkan di server ini.") },
} as const;

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ drive?: string }> }) {
  const t = await getT();
  const user = await requireUser();
  const { drive } = await searchParams;
  const notice = drive && drive in DRIVE_NOTICES ? DRIVE_NOTICES[drive as keyof typeof DRIVE_NOTICES] : null;
  const db = getDb();
  const [avatar, profile, reminder, driveLink] = await Promise.all([
    db.avatar.findUnique({ where: { userId: user.id } }),
    db.profile.findUnique({ where: { userId: user.id }, select: { username: true } }),
    db.reminderPref.findUnique({ where: { userId: user.id }, select: { emailBills: true, budgetAlerts: true } }),
    db.driveLink.findUnique({ where: { userId: user.id }, select: { googleEmail: true, lastBackupAt: true } }),
  ]);

  return (
    // HP: satu kolom. Layar lebar (md ke atas): dua kolom, dan urutan HP tetap sama persis.
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 md:max-w-none md:gap-5">
      <header className="relative flex min-h-10 items-center justify-center md:justify-start">
        <BackLink href="/dashboard" className="absolute left-0 md:hidden" />
        <h1 className="font-display text-lg font-semibold md:text-2xl md:font-bold md:tracking-tight">{t("Profil saya")}</h1>
      </header>

      {notice && (
        <UrlAlert param="drive" tone={notice.tone}>
          {t(notice.text)}
        </UrlAlert>
      )}

      <div className="flex flex-col gap-4 md:grid md:grid-cols-2 md:grid-rows-[auto_1fr] md:items-start md:gap-5">
        <div className="flex flex-col gap-4 md:gap-5">
          <section className="card relative flex flex-col items-center p-5 text-center">
            <Link href="/account/profile" aria-label={t("Ubah data diri")} className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full text-muted">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M4 20h4L19 9l-4-4L4 16v4Z" />
              </svg>
            </Link>
            <Avatar image={avatar?.image ?? null} initial={(user.name || "?").charAt(0).toUpperCase()} />
            <p className="mt-3 font-display text-lg font-semibold">{user.name}</p>
            <p className="break-all text-xs text-muted">{user.email}</p>
            {profile && <p className="text-xs text-muted">@{profile.username}</p>}
          </section>

          <ul className="card divide-y divide-line px-4">
            {LINKS.map(({ href, label, Icon, tone }) => (
              <li key={href}>
                <Link href={href} className="flex items-center gap-3 py-3">
                  <span className={`${badge} ${tone}`}>
                    <Icon width={20} height={20} />
                  </span>
                  <span className="text-sm font-medium">{t(label)}</span>
                  <ChevronIcon width={16} height={16} className="ml-auto shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-4 md:col-start-2 md:row-span-2 md:row-start-1 md:gap-5">
          <PreferencesSection emailOn={reminder?.emailBills ?? false} emailAvailable={emailConfigured()} budgetAlertsOn={reminder?.budgetAlerts ?? true} />

          <ExportSection />

          <DriveSection available={driveConfigured()} link={driveLink ? { email: driveLink.googleEmail, lastBackupAt: driveLink.lastBackupAt } : null} />
        </div>

        <div className="flex flex-col gap-4 md:col-start-1 md:row-start-2 md:gap-5">
          <SecuritySection />

          <footer className="card flex flex-col items-center gap-2 px-4 py-4">
            <p className="text-xs text-muted">{t("Finara AI v{version}", { version })}</p>
            <nav aria-label={t("Tautan bantuan")} className="flex items-center gap-5">
              {FOOTER_LINKS.map(({ href, label }) => (
                <Link key={label} href={href} className="-m-2 rounded-full p-2 text-sm font-semibold text-muted transition-colors hover:text-accent">
                  {t(label)}
                </Link>
              ))}
            </nav>
          </footer>

          <form action={signOut}>
            <button className="btn btn-danger w-full">{t("Keluar")}</button>
          </form>
        </div>
      </div>
    </div>
  );
}
