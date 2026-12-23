import type { Metadata } from "next";
import { InfoSections } from "@/app/(app)/account/info-sections";
import { PRIVACY_SECTIONS } from "@/app/(app)/account/privacy/sections";
import { BackHistory } from "@/components/back";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Privasi data") };
}

/** Kebijakan privasi yang bisa dibuka tanpa login. Alamatnya didaftarkan di Google Cloud. */
export default async function PublicPrivacyPage() {
  const t = await getT();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-6 py-6">
      <BackHistory />
      <div>
        <h1 className="font-display text-2xl font-semibold">{t("Privasi data")}</h1>
        <p className="mt-2 text-sm text-muted">
          {t("Finara AI adalah aplikasi pencatat keuangan pribadi. Halaman ini menjelaskan data apa yang dipakai dan untuk apa.")}
        </p>
      </div>
      <InfoSections sections={PRIVACY_SECTIONS} />
    </main>
  );
}
