import { LanguageToggle } from "@/components/language-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { BellIcon, GearIcon, GlobeIcon, MoonIcon, SunIcon, WarnIcon } from "@/components/ui";
import { getT } from "@/lib/i18n/server";
import { setBillEmails, setBudgetAlerts } from "./actions";
import { PrefSwitch } from "./pref-switch";

/** Isi yang berbeda di tiap mode. Dipilih lewat CSS, jadi berganti bersamaan dengan temanya dan sudah benar sejak halaman tampil. */
function ByTheme({ light, dark }: { light: React.ReactNode; dark: React.ReactNode }) {
  return (
    <>
      <span className="dark:hidden">{light}</span>
      <span className="hidden dark:inline">{dark}</span>
    </>
  );
}

function Row({ icon, title, hint, children }: { icon: React.ReactNode; title: React.ReactNode; hint: React.ReactNode; children: React.ReactNode }) {
  return (
    // Jarak dan ukuran ikonnya sama dengan judul kartu, jadi ikon dan tulisannya segaris dari atas ke bawah.
    <li className="relative flex items-center gap-2.5 py-3.5 pl-1 last:pb-1">
      <span className="grid w-5 shrink-0 place-items-center text-muted">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs text-muted">{hint}</p>
      </div>
      {children}
    </li>
  );
}

/** Kartu "Preferensi": saklar tema, bahasa, dan email pengingat tagihan dalam satu tempat. */
export async function PreferencesSection({ emailOn, emailAvailable, budgetAlertsOn }: { emailOn: boolean; emailAvailable: boolean; budgetAlertsOn: boolean }) {
  const t = await getT();
  return (
    <section aria-labelledby="preferences-title" className="card p-4">
      <h2 id="preferences-title" className="flex items-center gap-2.5 px-1 pb-1.5 pt-0.5 text-sm font-semibold">
        <GearIcon width={20} height={20} className="text-accent" />
        {t("Preferensi")}
      </h2>
      <ul className="divide-y divide-line">
        {/* Tulisannya menyebut mode tujuan, yaitu kebalikan dari mode yang sedang dipakai. */}
        <Row
          icon={<ByTheme light={<MoonIcon width={20} height={20} />} dark={<SunIcon width={20} height={20} />} />}
          title={<ByTheme light={t("Mode gelap")} dark={t("Mode terang")} />}
          hint={<ByTheme light={t("Ganti ke tampilan gelap")} dark={t("Ganti ke tampilan terang")} />}
        >
          <ThemeToggle />
        </Row>
        <Row icon={<GlobeIcon width={20} height={20} />} title={t("Bahasa")} hint={t("Pilih bahasa aplikasi")}>
          <LanguageToggle />
        </Row>
        <Row
          icon={<BellIcon width={20} height={20} />}
          title={t("Email pengingat tagihan")}
          hint={emailAvailable ? t("Terlambat atau jatuh tempo dalam 3 hari") : t("Pengiriman email belum diaktifkan di server ini.")}
        >
          <PrefSwitch initial={emailOn} available={emailAvailable} label={t("Email pengingat tagihan")} save={setBillEmails} />
        </Row>
        <Row icon={<WarnIcon width={20} height={20} />} title={t("Peringatan budget")} hint={t("Tampil di Beranda saat pengeluaran mendekati batas")}>
          <PrefSwitch initial={budgetAlertsOn} label={t("Peringatan budget")} save={setBudgetAlerts} />
        </Row>
      </ul>
    </section>
  );
}
