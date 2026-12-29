import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/auth";
import { FAQ_TOPICS, faqFor } from "@/lib/faq";
import { FaqList } from "./faq-list";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("FAQ") };
}

export default async function FaqPage() {
  const t = await getT();
  await requireUser();
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 md:max-w-none md:gap-6">
      <PageHeader title="FAQ" />

      <FaqList
        items={faqFor(false).map((f) => ({ topic: t(f.topic), q: t(f.q), a: t(f.a) }))}
        topics={FAQ_TOPICS.map((topic) => t(topic))}
      >
        <h2 className="font-display text-2xl font-semibold">{t("Ada yang bisa dibantu?")}</h2>
        <p className="mt-1 text-sm text-muted">{t("Jawaban singkat seputar memakai Finara AI.")}</p>
      </FaqList>
    </div>
  );
}
