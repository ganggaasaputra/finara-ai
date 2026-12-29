import type { Metadata } from "next";
import { FeatureHeader } from "@/components/feature-header";
import { FinaraBot } from "@/components/finara-bot";
import Link from "@/components/link";
import { requireUser } from "@/lib/auth";
import { currentMonth, formatRupiah, shiftMonth, wibDate } from "@/lib/dates";
import { getDb, type Db } from "@/lib/db";
import { savedConsultations, type Consultation } from "@/lib/finance/consult";
import { isTopic, topicOf } from "@/lib/finance/consult-topics";
import { shortDate } from "@/lib/finance/date-label";
import { budgetStatus } from "@/lib/finance/queries";
import { INTL_TAG, type Locale } from "@/lib/i18n/config";
import { getI18n, getT } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n/translate";
import { StepAction } from "./step-action";
import { ConsultAgain, TopicList } from "./topic-list";

/** Sarannya dibuat AI lewat server action di halaman ini. */
export const maxDuration = 60;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Konsultan Keuangan") };
}

export default async function ConsultPage({
  searchParams,
}: {
  /** Topik yang hasil terakhirnya dibuka. Tanpa ini, daftar topiknya yang tampil. */
  searchParams: Promise<{ topik?: string }>;
}) {
  const user = await requireUser();
  const { t, locale } = await getI18n();
  const { topik } = await searchParams;
  const db = getDb();
  const saved = await savedConsultations(db, user.id);
  const open = isTopic(topik) ? saved.find((c) => c.topic === topik) : undefined;
  if (open) return <Result consultation={open} userId={user.id} db={db} t={t} locale={locale} />;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 md:max-w-none md:gap-5">
      <FeatureHeader title={t("Konsultan Keuangan")} />
      <section className="rise glass-rim flex items-center gap-4 rounded-[32px] bg-hero p-5 text-hero-ink md:px-8 md:py-6">
        <div className="min-w-0 flex-1">
          <h2 className="text-balance font-display text-xl font-semibold md:text-2xl">{t("Mau bahas apa hari ini?")}</h2>
          <p className="mt-1 max-w-md text-pretty text-sm text-hero-sub">{t("Sarannya dibuat dari catatanmu, dan langkahnya bisa langsung dipasang.")}</p>
        </div>
        <FinaraBot size={84} className="drop-shadow-[0_4px_10px_rgb(10_26_138/0.4)] md:h-24 md:w-24" />
      </section>
      <TopicList done={Object.fromEntries(saved.map((c) => [c.topic, shortDate(wibDate(c.createdAt), INTL_TAG[locale])]))} />
      <Link href="/chat" className="-mt-1 self-center rounded-full px-4 py-2 text-sm font-medium text-accent">
        {t("Topik lain? Tanya di chat")}
      </Link>
    </div>
  );
}

async function Result({ consultation, userId, db, t, locale }: { consultation: Consultation; userId: string; db: Db; t: T; locale: Locale }) {
  const { topic, content, createdAt } = consultation;
  const month = currentMonth();
  // Yang sudah dikerjakan dibaca dari data terbaru, jadi tetap benar walau diubah di halaman lain.
  const [categories, budgets, goals] = await Promise.all([
    db.category.findMany({ where: { userId, kind: "EXPENSE" }, select: { id: true, name: true } }),
    budgetStatus(db, userId, month),
    db.goal.findMany({ where: { userId }, select: { name: true } }),
  ]);
  const { headline, diagnosis } = content.text[locale];
  const title = t(topicOf(topic).title);
  const basis = [
    { label: t("Pemasukan sebulan"), value: formatRupiah(content.basis.income) },
    { label: t("Pengeluaran sebulan"), value: formatRupiah(content.basis.expense) },
    ...(content.basis.score === null ? [] : [{ label: t("Skor Cash Flow"), value: String(content.basis.score) }]),
  ];

  function action(step: Consultation["content"]["steps"][number]) {
    if (step.action === "budget") {
      const category = categories.find((c) => c.name === step.name);
      if (!category) return null;
      const current = budgets.find((b) => b.category === step.name)?.limit;
      const values = { category: t(step.name), amount: formatRupiah(step.amount) };
      return (
        <StepAction
          run={{ kind: "budget", categoryId: category.id, limit: step.amount }}
          text={t("Pasang budget {amount}", values)}
          doneText={t("Budget {category} {amount} terpasang", values)}
          done={current === step.amount}
        />
      );
    }
    if (step.action === "goal") {
      return (
        <StepAction
          run={{ kind: "goal", name: step.name, target: step.amount, dueMonth: step.months > 0 ? shiftMonth(month, step.months - 1) : null }}
          text={t("Buat target {name}", { name: step.name })}
          doneText={t("Target {name} sudah ada", { name: step.name })}
          done={goals.some((g) => g.name.toLowerCase() === step.name.toLowerCase())}
        />
      );
    }
    const link = { saving: { href: goals.length > 0 ? "/goals" : "/transactions?catat=tabungan#tabungan", text: t("Setor tabungan") }, bills: { href: "/transactions?jenis=tagihan#riwayat", text: t("Lihat tagihan") }, none: null }[step.action];
    return (
      link && (
        <Link href={link.href} className="btn btn-quiet mt-3 min-h-10! px-4! text-sm">
          {link.text}
        </Link>
      )
    );
  }

  return (
    // HP: satu kolom. Layar lebar: langkahnya di kiri, keadaan yang mendasarinya di kanan.
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 md:max-w-none md:gap-5">
      <FeatureHeader title={title} />
      <div className="flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:items-start md:gap-5">
        <div className="flex flex-col gap-4 md:col-start-2 md:gap-5">
          <section className="rise glass-rim rounded-[32px] bg-hero p-5 text-hero-ink md:p-6">
            <h2 className="text-balance font-display text-xl font-semibold">{headline}</h2>
            <p className="mt-2 text-pretty text-sm leading-relaxed">{diagnosis}</p>
            <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-3 border-t border-white/20 pt-3 text-sm">
              {basis.map((b) => (
                <div key={b.label}>
                  <dt className="text-xs text-hero-sub">{b.label}</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums">{b.value}</dd>
                </div>
              ))}
            </dl>
          </section>
          <div className="flex flex-wrap items-center gap-2 max-md:hidden">
            <Follow topic={title} t={t} />
            <ConsultAgain topic={topic} />
          </div>
        </div>

        <section aria-labelledby="langkah" className="md:col-start-1 md:row-start-1">
          <h2 id="langkah" className="sr-only">
            {t("Langkahnya")}
          </h2>
          <ol className="card divide-y divide-line px-4 md:px-5">
            {content.steps.map((step, i) => (
              <li key={step.text.id.title} className="rise flex gap-3.5 py-4" style={{ animationDelay: `${80 + i * 70}ms` }}>
                <span aria-hidden="true" className="w-5 shrink-0 font-display text-lg font-semibold leading-6 text-accent">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold leading-6">{step.text[locale].title}</h3>
                  <p className="text-pretty text-sm text-muted">{step.text[locale].detail}</p>
                  {action(step)}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <div className="flex flex-wrap items-center justify-center gap-2 md:hidden">
          <Follow topic={title} t={t} />
          <ConsultAgain topic={topic} />
        </div>
      </div>
      <p className="text-center text-xs text-muted md:text-left">
        {t("Dibahas {date}. Saran umum dari AI, bukan nasihat investasi.", { date: shortDate(wibDate(createdAt), INTL_TAG[locale]) })}
      </p>
    </div>
  );
}

const Follow = ({ topic, t }: { topic: string; t: T }) => (
  <Link href={`/chat/room?q=${encodeURIComponent(t("Aku mau lanjut bahas hasil konsultasi: {topic}", { topic }))}`} className="btn btn-primary min-h-10! px-4! text-sm">
    {t("Lanjut di chat")}
  </Link>
);
