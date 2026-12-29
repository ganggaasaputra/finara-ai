import type { Metadata } from "next";
import { FeatureHeader } from "@/components/feature-header";
import { CheckupIcon } from "@/components/feature-icons";
import Link from "@/components/link";
import { CheckIcon, ChevronIcon, Meter, StarsIcon, WarnIcon } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { checkupStatus, type Checkup } from "@/lib/finance/checkup";
import { longDate, rangeLabel } from "@/lib/finance/date-label";
import { MIN_TRANSACTIONS } from "@/lib/finance/week";
import { INTL_TAG, type Locale } from "@/lib/i18n/config";
import { getI18n, getT } from "@/lib/i18n/server";
import { tr, type T } from "@/lib/i18n/translate";
import { CheckupButton } from "./checkup-button";
import { WeekNumbers } from "./week-numbers";

/** Tulisannya dibuat AI lewat server action di halaman ini. */
export const maxDuration = 60;

const NEXT = {
  budget: { href: "/budget", text: tr("Buka Budget") },
  goals: { href: "/goals", text: tr("Buka Target") },
  bills: { href: "/transactions?jenis=tagihan#riwayat", text: tr("Lihat tagihan") },
  spending: { href: "/spending?tab=keluar", text: tr("Lihat pengeluaran") },
  consult: { href: "/consult", text: tr("Tanya konsultan") },
};
const TONE = {
  warn: { Icon: WarnIcon, className: "text-warning" },
  good: { Icon: CheckIcon, className: "text-gain" },
  info: { Icon: StarsIcon, className: "text-accent" },
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Cek Finansial") };
}

export default async function CheckupPage({
  searchParams,
}: {
  /** Senin minggu yang dibuka lagi (YYYY-MM-DD). Tanpa ini, minggu berjalan. */
  searchParams: Promise<{ minggu?: string }>;
}) {
  const user = await requireUser();
  const { t, locale } = await getI18n();
  const tag = INTL_TAG[locale];
  const { minggu } = await searchParams;
  const { current, week, older, nextUpdate } = await checkupStatus(getDb(), user.id);
  const past = older.find((c) => c.key === minggu);
  const report = past ?? current;
  const others = [...(past && current ? [current] : []), ...older].filter((c) => c !== report);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 md:max-w-none md:gap-5">
      <FeatureHeader title={t("Cek Finansial")} />

      <div className="flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:items-start md:gap-5">
        <div className="flex flex-col gap-4 md:gap-5">
          {report ? (
            <Report report={report} t={t} locale={locale} footer={report === current ? t("Diperbarui lagi {date}.", { date: longDate(nextUpdate, tag) }) : rangeLabel(report.content.facts.from, report.content.facts.to, tag)} />
          ) : (
            <section className="rise card px-5 py-8">
              {week && week.count >= MIN_TRANSACTIONS ? (
                <CheckupButton />
              ) : (
                <div className="flex flex-col items-center text-center">
                  <CheckupIcon width={48} height={48} className="text-accent" />
                  <h2 className="mt-3 font-display text-lg font-semibold">
                    {week?.count ? t("Tinggal {count} transaksi lagi", { count: MIN_TRANSACTIONS - week.count }) : t("Catat {count} transaksi dulu", { count: MIN_TRANSACTIONS })}
                  </h2>
                  <p className="mt-1 max-w-sm text-pretty text-sm text-muted">{t("Setelah itu Finara bisa merangkum tujuh hari terakhirmu.")}</p>
                  <div className="mt-5 w-full max-w-xs">
                    <Meter percent={((week?.count ?? 0) / MIN_TRANSACTIONS) * 100} label={t("{count} dari {total} transaksi", { count: week?.count ?? 0, total: MIN_TRANSACTIONS })} />
                    <p className="mt-2 text-xs tabular-nums text-muted">{t("{count} dari {total} transaksi", { count: week?.count ?? 0, total: MIN_TRANSACTIONS })}</p>
                  </div>
                  <Link href="/transactions#catat" className="btn btn-primary mt-5">
                    {t("Catat transaksi")}
                  </Link>
                </div>
              )}
            </section>
          )}
        </div>

        {(report || (week && week.count > 0)) && (
          <div className="flex flex-col gap-4 md:gap-5">
            <WeekNumbers facts={report ? report.content.facts : week!} t={t} tag={tag} />
          </div>
        )}
      </div>

      {others.length > 0 && (
        <section aria-labelledby="minggu-lain">
          <h2 id="minggu-lain" className="px-1 text-sm font-bold text-muted">
            {t("Minggu lainnya")}
          </h2>
          <ul className="card mt-2 divide-y divide-line px-4">
            {others.map((c) => (
              <li key={c.key}>
                <Link href={c === current ? "/checkup" : `/checkup?minggu=${c.key}`} replace scroll className="flex items-center gap-3 py-3.5 md:transition-colors md:hover:text-accent">
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs text-muted">{rangeLabel(c.content.facts.from, c.content.facts.to, tag)}</span>
                    <span className="block text-sm font-semibold">{c.content.text[locale].headline}</span>
                  </span>
                  <ChevronIcon width={16} height={16} className="shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Report({ report, t, locale, footer }: { report: Checkup; t: T; locale: Locale; footer: string }) {
  const { headline, summary, highlights, suggestion } = report.content.text[locale];
  const next = NEXT[report.content.next];
  return (
    <>
      <article className="rise card p-5 md:p-6">
        <h2 className="text-balance font-display text-xl font-semibold md:text-2xl">{headline}</h2>
        <p className="mt-2 max-w-[65ch] text-pretty text-sm leading-relaxed">{summary}</p>
        <ul className="mt-4 divide-y divide-line border-t border-line">
          {highlights.map((h, i) => {
            const { Icon, className } = TONE[h.tone];
            return (
              <li key={h.text} className="rise flex items-start gap-3 py-3" style={{ animationDelay: `${120 + i * 70}ms` }}>
                <Icon width={22} height={22} className={`shrink-0 ${className}`} />
                <p className="min-w-0 flex-1 text-pretty text-sm">{h.text}</p>
              </li>
            );
          })}
        </ul>
        <p className="border-t border-line pt-3 text-xs text-muted">{footer}</p>
      </article>

      <section aria-labelledby="saran" className="rise rounded-3xl bg-accent-soft p-4 [box-shadow:var(--glass-rim)] md:p-5" style={{ animationDelay: "140ms" }}>
        <h2 id="saran" className="text-sm font-semibold">
          {t("Untuk tujuh hari ke depan")}
        </h2>
        <p className="mt-1 text-pretty text-sm">{suggestion}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href={next.href} className="btn btn-primary min-h-10! px-4! text-sm">
            {t(next.text)}
          </Link>
          <Link href={`/chat/room?q=${encodeURIComponent(t("Jelaskan cek finansialku minggu ini"))}`} className="btn btn-quiet min-h-10! px-4! text-sm">
            {t("Bahas di chat")}
          </Link>
        </div>
      </section>
    </>
  );
}
