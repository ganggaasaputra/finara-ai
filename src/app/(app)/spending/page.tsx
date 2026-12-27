import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { statisticsData, statisticsQuery } from "@/lib/finance/statistics";
import { INTL_TAG } from "@/lib/i18n/config";
import { getI18n, getT } from "@/lib/i18n/server";
import { SpendingView } from "./spending-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Statistik") };
}

export default async function SpendingPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; bulan?: string }>;
}) {
  const { t, locale } = await getI18n();
  const user = await requireUser();
  const { tab, bulan } = await searchParams;
  return <SpendingView data={await statisticsData(getDb(), user.id, statisticsQuery(tab, bulan), t, INTL_TAG[locale])} />;
}
