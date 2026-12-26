import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { InfoSections } from "../info-sections";
import { PRIVACY_SECTIONS } from "./sections";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Privasi data") };
}

export default async function PrivacyPage() {
  const t = await getT();
  await requireUser();
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 md:max-w-none md:gap-5">
      <PageHeader title={t("Privasi data")} />
      <InfoSections sections={PRIVACY_SECTIONS} />
    </div>
  );
}
