import type { Metadata } from "next";
import Link from "@/components/link";
import { ChevronIcon } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { FAQ, FAQ_TOPICS } from "@/lib/faq";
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
    <div className="mx-auto flex w-full max-w-md flex-col gap-4">
      <header className="relative flex items-center justify-center">
        <Link href="/account" aria-label={t("Kembali")} className="absolute left-0 -ml-2 grid h-10 w-10 place-items-center rounded-full">
          <ChevronIcon width={22} height={22} className="rotate-180" />
        </Link>
        <h1 className="font-display text-lg font-semibold">FAQ</h1>
      </header>

      <div>
        <h2 className="font-display text-2xl font-semibold">{t("Ada yang bisa dibantu?")}</h2>
        <p className="mt-1 text-sm text-muted">{t("Jawaban singkat seputar memakai Finara AI.")}</p>
      </div>

      <FaqList
        items={FAQ.map((f) => ({ topic: t(f.topic), q: t(f.q), a: t(f.a) }))}
        topics={FAQ_TOPICS.map((topic) => t(topic))}
      />
    </div>
  );
}
