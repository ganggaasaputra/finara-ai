import { PageTransition, PanelTransition } from "@/components/auth-transition";
import { CategoryAvatar } from "@/components/ui";
import { FinaraBrand } from "@/components/finara-logo";
import { getT } from "@/lib/i18n/server";
import { tr } from "@/lib/i18n/translate";

// Contoh tampilan untuk panel biru, bukan data asli.
const SAMPLE = [
  { title: tr("Makan siang"), category: tr("Makan"), amount: "-Rp25.000" },
  { title: "Toko Sejahtera", category: tr("Belanja"), amount: "-Rp80.500" },
  { title: tr("Gaji bulanan"), category: tr("Gaji"), amount: "+Rp5.000.000", income: true },
];

/** Cuplikan ringkasan keuangan: sisa budget dan transaksi terakhir. */
async function SummaryPreview() {
  const t = await getT();
  return (
    <div aria-hidden="true" className="rounded-3xl bg-surface p-6 text-ink shadow-xl shadow-black/15">
      <p className="text-sm text-muted">{t("Sisa budget bulan ini")}</p>
      <p className="mt-1 font-display text-4xl font-bold">Rp1.020.000</p>
      <div className="mt-4 h-2 rounded-full bg-line">
        <div className="h-full w-[60%] rounded-full bg-accent" />
      </div>
      <p className="mt-2.5 flex justify-between text-xs text-muted">
        <span>{t("{spent} dari {limit} terpakai", { spent: "Rp1.530.000", limit: "Rp2.550.000" })}</span>
        <span className="font-semibold text-ink">{t("Jatah {amount} per hari", { amount: "Rp85.000" })}</span>
      </p>
      <ul className="mt-5 flex flex-col gap-4 border-t border-line pt-5">
        {SAMPLE.map(({ title, category, amount, income }) => (
          <li key={title} className="flex items-center gap-3">
            <CategoryAvatar name={t(category)} />
            <div>
              <p className="text-sm font-semibold">{t(title)}</p>
              <p className="text-xs text-muted">{t(category)}</p>
            </div>
            <p className={`ml-auto text-sm font-semibold ${income ? "text-gain" : ""}`}>{amount}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Kerangka halaman masuk/daftar: panel merek di desktop, form di tengah. */
export async function AuthShell({ children }: { children: React.ReactNode }) {
  const t = await getT();
  return (
    <PageTransition>
      <div className="grid min-h-dvh flex-1 lg:grid-cols-[1.05fr_1fr]">
        <PanelTransition>
          <aside className="sticky top-0 hidden min-h-dvh flex-col self-start bg-hero p-12 text-hero-ink lg:flex">
            <FinaraBrand onDark />
            <div className="mx-auto flex w-full max-w-[27rem] flex-1 flex-col justify-center py-8 2xl:[zoom:1.15]">
              <SummaryPreview />
              <h2 className="mt-9 text-balance font-display text-3xl font-bold">{t("Tahu ke mana uangmu pergi, tanpa repot mencatat.")}</h2>
            </div>
          </aside>
        </PanelTransition>

        <div className="flex flex-col">
          <div className="px-6 py-5 lg:hidden">
            <FinaraBrand />
          </div>
          <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 pb-12 pt-4 sm:justify-center lg:py-8">{children}</main>
        </div>
      </div>
    </PageTransition>
  );
}

/** Judul dan penjelasan singkat di atas form. */
export function AuthTitle({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <h1 className="font-display text-2xl font-semibold lg:text-3xl">{title}</h1>
      <p className="mt-1.5 text-sm text-muted lg:text-base">{children}</p>
    </>
  );
}
