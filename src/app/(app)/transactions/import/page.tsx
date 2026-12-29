import type { Metadata } from "next";
import { FeatureHeader } from "@/components/feature-header";
import { requireUser } from "@/lib/auth";
import { currentDate } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { listSources } from "@/lib/finance/queries";
import { getT } from "@/lib/i18n/server";
import { StatementImport } from "./statement-import";

/** Membaca mutasi berisi ratusan baris bisa memakan waktu sekitar satu menit. */
export const maxDuration = 120;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Impor mutasi") };
}

export default async function ImportPage() {
  const user = await requireUser();
  const t = await getT();
  const db = getDb();
  const [categories, sources] = await Promise.all([
    db.category.findMany({ where: { userId: user.id }, orderBy: { name: "asc" }, select: { id: true, name: true, kind: true, emoji: true } }),
    listSources(db, user.id),
  ]);
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 md:max-w-none md:gap-5">
      <FeatureHeader title={t("Impor mutasi")} />
      <StatementImport categories={categories} sources={sources} today={currentDate()} />
    </div>
  );
}
