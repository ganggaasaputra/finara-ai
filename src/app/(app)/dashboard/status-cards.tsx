import type { ReactNode } from "react";
import { CheckupIcon, GoalIcon, ScoreIcon } from "@/components/feature-icons";
import Link from "@/components/link";
import { ScoreRing } from "@/components/score-ring";
import { BudgetIcon, ChevronIcon, Meter } from "@/components/ui";
import { formatRupiah } from "@/lib/dates";
import type { checkupStatus } from "@/lib/finance/checkup";
import type { GoalItem } from "@/lib/finance/goal-plan";
import { NEARLY_USED } from "@/lib/finance/pace";
import type { CashFlowScore } from "@/lib/finance/score";
import { LEVEL_LABEL, missingText } from "@/lib/finance/score-text";
import { compactRupiah } from "@/lib/finance/summary";
import { MIN_TRANSACTIONS } from "@/lib/finance/week";
import type { Locale } from "@/lib/i18n/config";
import type { T } from "@/lib/i18n/translate";

// Kartu kecil di Beranda. Masing-masing menampilkan keadaan satu fitur dan membukanya saat ditekan.

const card = "card transition md:hover:text-accent active:scale-[0.98]";

function Row({ href, icon, title, children }: { href: string; icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <Link href={href} className={`${card} flex items-center gap-3 p-4`}>
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-muted">{title}</span>
        {children}
      </span>
      <ChevronIcon width={16} height={16} className="shrink-0 text-muted" />
    </Link>
  );
}

/** Muncul hanya bila ada yang bisa dibuka: tulisan minggu ini, atau catatannya sudah cukup untuk membuatnya. */
export function CheckupCard({ status, t, locale }: { status: Awaited<ReturnType<typeof checkupStatus>>; t: T; locale: Locale }) {
  const { current, week } = status;
  if (!current && (week?.count ?? 0) < MIN_TRANSACTIONS) return null;
  return (
    <Row href="/checkup" icon={<CheckupIcon width={28} height={28} className="shrink-0 text-accent" />} title={t("Cek Finansial minggu ini")}>
      <span className="mt-0.5 line-clamp-2 text-sm font-semibold">{current ? current.content.text[locale].headline : t("Siap dibuat dari {count} transaksimu", { count: week?.count ?? 0 })}</span>
    </Row>
  );
}

export function BudgetCard({ limit, spent, t }: { limit: number; spent: number; t: T }) {
  const used = limit > 0 ? Math.round((spent / limit) * 100) : 0;
  const over = spent > limit;
  return (
    <Row href="/budget" icon={<BudgetIcon used={limit > 0 ? Math.min(100, used) : undefined} width={28} height={28} className="shrink-0 text-accent" />} title={limit > 0 ? t("Budget bulan ini") : t("Budget")}>
      {limit > 0 ? (
        <>
          <span className={`mt-0.5 block text-sm font-semibold ${over ? "text-over" : ""}`}>{over ? t("Lewat budget {amount}", { amount: formatRupiah(spent - limit) }) : t("Sisa {left} dari {limit}", { left: formatRupiah(limit - spent), limit: formatRupiah(limit) })}</span>
          <span className="mt-2 block">
            <Meter percent={used} label={t("{pct} persen", { pct: used })} tone={over ? "bg-over" : used >= NEARLY_USED ? "bg-warning-fill" : "bg-accent"} delay={200} />
          </span>
        </>
      ) : (
        <span className="mt-0.5 block text-sm font-semibold">{t("Biar Finara yang menyusunkan")}</span>
      )}
    </Row>
  );
}

/** Setengah lebar: skor di kiri, target yang paling dekat tenggatnya di kanan. */
export function ScoreAndGoal({ score, goals, t, tag }: { score: CashFlowScore; goals: GoalItem[]; t: T; tag: string }) {
  const running = goals.filter((g) => g.state !== "finished");
  const [goal] = running;
  const half = `${card} flex min-w-0 flex-col p-4`;
  return (
    <div className="grid grid-cols-2 gap-3 md:gap-5">
      <Link href="/score" className={half}>
        <span className="text-xs text-muted">{t("Skor Cash Flow")}</span>
        {score.ready ? (
          <span className="flex flex-1 flex-col items-center justify-center pt-2">
            <ScoreRing score={score.score} size={92} label={t("Skor {score} dari 100", { score: score.score })} className="text-accent" />
            <span className="-mt-2 text-sm font-semibold">{t(LEVEL_LABEL[score.level])}</span>
          </span>
        ) : (
          <>
            <ScoreIcon width={32} height={32} className="mt-3 text-accent" />
            <span className="mt-2 text-pretty text-sm font-semibold">{missingText(score, t)}</span>
          </>
        )}
      </Link>

      <Link href={goal ? "/goals" : "/goals?baru=1"} className={half}>
        <span className="text-xs text-muted">{t("Target")}</span>
        {goal ? (
          <>
            <span className="mt-1 truncate text-sm font-semibold">{goal.name}</span>
            <span className="mt-auto pt-2 font-display text-2xl font-semibold tabular-nums">{goal.percent}%</span>
            <span className="mt-1.5">
              <Meter percent={goal.percent} label={t("{pct} persen", { pct: goal.percent })} tone={goal.percent >= 100 ? "bg-gain" : "bg-accent"} delay={250} />
            </span>
            <span className="mt-1.5 text-[0.6875rem] text-muted">
              {running.length > 1 ? t("dan {count} target lainnya", { count: running.length - 1 }) : goal.remaining > 0 ? t("Kurang {left}", { left: compactRupiah(goal.remaining, tag) }) : t("Tercapai")}
            </span>
          </>
        ) : (
          <>
            <GoalIcon width={32} height={32} className="mt-3 text-accent" />
            <span className="mt-2 text-pretty text-sm font-semibold">{t("Buat target pertamamu")}</span>
          </>
        )}
      </Link>
    </div>
  );
}
