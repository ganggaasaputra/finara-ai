import type { Metadata } from "next";
import { FeatureHeader } from "@/components/feature-header";
import { ScoreIcon } from "@/components/feature-icons";
import { InOutChart } from "@/components/in-out-chart";
import Link from "@/components/link";
import { ScoreRing } from "@/components/score-ring";
import { ChevronIcon, Meter } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { currentMonth } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { monthlyTrend } from "@/lib/finance/queries";
import { cashFlowScore, weakestPart } from "@/lib/finance/score";
import { LEVEL_LABEL, missingText, partText } from "@/lib/finance/score-text";
import { INTL_TAG } from "@/lib/i18n/config";
import { getI18n, getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Skor Cash Flow") };
}

export default async function ScorePage() {
  const { t, locale } = await getI18n();
  const tag = INTL_TAG[locale];
  const user = await requireUser();
  const db = getDb();
  const [score, trend] = await Promise.all([cashFlowScore(db, user.id), monthlyTrend(db, user.id, currentMonth())]);

  if (!score.ready) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 md:max-w-none md:gap-5">
        <FeatureHeader title={t("Skor Cash Flow")} />
        <section className="rise card flex flex-col items-center px-5 py-10 text-center">
          <ScoreIcon width={48} height={48} className="text-accent" />
          <h2 className="mt-3 font-display text-lg font-semibold">{t("Skormu belum bisa dihitung")}</h2>
          <p className="mt-1 max-w-sm text-pretty text-sm text-muted">{missingText(score, t)}</p>
          <Link href="/transactions#catat" className="btn btn-primary mt-5">
            {t("Catat transaksi")}
          </Link>
        </section>
      </div>
    );
  }

  const weakest = weakestPart(score.parts);
  const fix = partText(weakest, score, t, tag);
  const perfect = weakest.points >= weakest.max * 0.9;

  return (
    // HP: satu kolom. Layar lebar: skor dan sarannya di kolom kanan, rinciannya di kiri.
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 md:max-w-none md:gap-5">
      <FeatureHeader title={t("Skor Cash Flow")} />

      <div className="flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:items-start md:gap-5">
        <div className="flex flex-col gap-4 md:col-start-2 md:gap-5">
          <section aria-label={t("Skormu")} className="rise glass-rim flex flex-col items-center rounded-[32px] bg-hero px-5 pb-6 pt-5 text-center text-hero-ink">
            <ScoreRing score={score.score} size={168} label={t("Skor {score} dari 100", { score: score.score })} />
            <p className="-mt-3 font-display text-xl font-semibold">{t(LEVEL_LABEL[score.level])}</p>
            <p className="mt-1 text-xs text-hero-sub">{t("Dari catatan {days} hari terakhir", { days: score.days })}</p>
          </section>

          <section aria-label={t("Langkah berikutnya")} className="rise rounded-3xl bg-accent-soft p-4 [box-shadow:var(--glass-rim)]" style={{ animationDelay: "70ms" }}>
            <p className="text-sm">
              {perfect ? (
                t("Semua bagian sudah kuat. Pertahankan, ya!")
              ) : (
                <>
                  <strong className="font-semibold">{t("Yang paling terasa kalau dibenahi: {part}.", { part: fix.title.toLowerCase() })}</strong> {fix.detail}
                </>
              )}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {!perfect && (
                <Link href={fix.href} className="btn btn-primary min-h-10! px-4! text-sm">
                  {fix.action}
                </Link>
              )}
              <Link href="/consult" className="btn btn-quiet min-h-10! px-4! text-sm">
                {t("Tanya konsultan")}
              </Link>
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-4 md:col-start-1 md:row-start-1 md:gap-5">
          <section aria-labelledby="penilaian" className="rise card px-4 pt-4" style={{ animationDelay: "140ms" }}>
            <h2 id="penilaian" className="font-display text-base font-semibold">
              {t("Penilaiannya")}
            </h2>
            <ul className="mt-1 divide-y divide-line">
              {score.parts.map((part, i) => {
                const { title, detail, href } = partText(part, score, t, tag);
                const share = part.points / part.max;
                return (
                  <li key={part.id}>
                    <Link href={href} className="flex items-center gap-3 py-3.5 md:transition-colors md:hover:text-accent">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="text-sm font-semibold">{title}</p>
                          <p className="shrink-0 text-xs tabular-nums text-muted">{t("{points} dari {max}", { points: part.points, max: part.max })}</p>
                        </div>
                        <div className="my-2">
                          <Meter percent={share * 100} label={t("{pct} persen", { pct: Math.round(share * 100) })} tone={share >= 0.7 ? "bg-gain" : share >= 0.4 ? "bg-warning-fill" : "bg-over"} delay={250 + i * 80} />
                        </div>
                        <p className="text-xs text-muted">{detail}</p>
                      </div>
                      <ChevronIcon width={16} height={16} className="shrink-0 text-muted" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="rise card p-4" style={{ animationDelay: "210ms" }}>
            <InOutChart months={trend.map((m) => ({ month: m.month, income: m.income, expense: m.expense }))} />
          </section>
        </div>
      </div>
    </div>
  );
}
