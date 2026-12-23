import { LanguageToggle } from "@/components/language-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { BellIcon, GearIcon, GlobeIcon, MoonIcon, WarnIcon } from "@/components/ui";
import { getT } from "@/lib/i18n/server";
import { setBillEmails, setBudgetAlerts } from "./actions";
import { PrefSwitch } from "./reminder-row";

function Row({ icon, title, hint, children }: { icon: React.ReactNode; title: string; hint: string; children: React.ReactNode }) {
  return (
    <li className="relative flex items-center gap-3">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-paper text-muted">{icon}</span>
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
      <h2 id="preferences-title" className="flex items-center gap-2.5 px-1 pb-4 pt-0.5 text-sm font-semibold">
        <GearIcon width={20} height={20} className="text-accent" />
        {t("Preferensi")}
      </h2>
      <ul className="flex flex-col gap-4">
        <Row icon={<MoonIcon width={20} height={20} />} title={t("Mode gelap")} hint={t("Ganti ke tampilan gelap")}>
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
