import { CheckIcon } from "@/components/ui";
import { FinaraBrand } from "@/components/finara-logo";
import { getT } from "@/lib/i18n/server";
import { tr } from "@/lib/i18n/translate";

const POINTS = [
  tr("Catat dengan satu kalimat, misalnya “makan siang 25 ribu”"),
  tr("Foto struk dibaca otomatis, tanpa ketik ulang"),
  tr("Tanya asisten AI ke mana uangmu pergi"),
];

/** Kerangka halaman masuk/daftar: panel merek di desktop, form di tengah. */
export async function AuthShell({ children }: { children: React.ReactNode }) {
  const t = await getT();
  return (
    <div className="grid min-h-dvh flex-1 lg:grid-cols-[1.05fr_1fr]">
      <aside className="hidden flex-col justify-between bg-hero p-12 text-hero-ink lg:flex">
        <FinaraBrand onDark />

        <div className="max-w-md">
          <h2 className="font-display text-4xl font-extrabold leading-tight tracking-tight">
            {t("Tahu ke mana uangmu pergi, tanpa repot mencatat.")}
          </h2>
          <ul className="mt-8 flex flex-col gap-4">
            {POINTS.map((p) => (
              <li key={p} className="flex items-start gap-3 text-hero-sub">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-hero-fill text-hero">
                  <CheckIcon width={14} height={14} strokeWidth={3} />
                </span>
                {t(p)}
              </li>
            ))}
          </ul>
        </div>

        {/* Contoh tampilan, bukan data asli. */}
        <div aria-hidden="true" className="max-w-sm rounded-3xl bg-white/10 p-6">
          <p className="text-sm font-semibold text-hero-sub">{t("Contoh jatah harian")}</p>
          <p className="mt-1 font-display text-3xl font-extrabold">
            Rp85.000<span className="ml-2 text-base font-semibold text-hero-sub">{t("per hari")}</span>
          </p>
          <div className="mt-4 h-2.5 rounded-full bg-hero-track">
            <div className="h-full w-[62%] rounded-full bg-hero-fill" />
          </div>
          <p className="mt-2 text-xs text-hero-sub">{t("62% budget terpakai, 58% bulan berlalu")}</p>
        </div>
      </aside>

      <div className="flex flex-col">
        <div className="px-6 py-5">
          <div className="lg:invisible">
            <FinaraBrand />
          </div>
        </div>
        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 pb-16">{children}</main>
      </div>
    </div>
  );
}
