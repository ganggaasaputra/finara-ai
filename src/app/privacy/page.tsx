import type { Metadata } from "next";
import { InfoSections } from "@/app/(app)/account/info-sections";
import { PRIVACY_SECTIONS } from "@/app/(app)/account/privacy/sections";
import { BackHistory } from "@/components/back";
import { FinaraBrand } from "@/components/finara-logo";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Privasi data") };
}

/** Kebijakan privasi yang bisa dibuka tanpa login. Alamatnya didaftarkan di Google Cloud. */
export default async function PublicPrivacyPage() {
  const t = await getT();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-6 py-6 md:max-w-5xl md:gap-8 md:px-8 md:py-8">
      <div className="max-md:hidden">
        <FinaraBrand />
      </div>
      <div className="flex flex-col gap-4 md:flex-row">
        <BackHistory />
        <div>
          <h1 className="font-display text-2xl font-semibold md:text-3xl md:font-bold">{t("Privasi data")}</h1>
          <p className="mt-2 text-sm text-muted md:text-base">
            {t("Finara AI adalah aplikasi pencatat keuangan pribadi. Halaman ini menjelaskan data apa yang dipakai dan untuk apa.")}
          </p>
        </div>
      </div>
      <InfoSections sections={PRIVACY_SECTIONS} />
    </main>
  );
}
