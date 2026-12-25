import Link from "@/components/link";
import { CheckIcon, StarsIcon, WarnIcon } from "@/components/ui";
import type { Insight } from "@/lib/finance/insight";
import type { T } from "@/lib/i18n/translate";

const TONE = {
  warn: { Icon: WarnIcon, className: "bg-warning-soft text-warning" },
  good: { Icon: CheckIcon, className: "bg-gain-soft text-gain" },
  info: { Icon: StarsIcon, className: "bg-surface text-accent" },
};

const chip = "rounded-full bg-surface px-3 py-2 text-xs font-medium text-accent [box-shadow:var(--glass-rim)]";

/** Kartu sorotan: satu hal yang paling perlu diketahui saat ini, lalu langkah berikutnya. Pertanyaannya dibawa ke chat. */
export function InsightCard({ insight, t }: { insight: Insight; t: T }) {
  const { Icon, className } = TONE[insight.tone];
  return (
    <section aria-label={t("Sorotan bulan ini")} className="mt-4 rounded-3xl bg-accent-soft p-4 [box-shadow:var(--glass-rim)]">
      <div className="flex items-start gap-3">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${className}`}>
          <Icon width={18} height={18} />
        </span>
        <p className="min-w-0 flex-1 self-center text-sm">{insight.text}</p>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {insight.chips.map(({ text, href }) =>
          // Tautan biasa untuk "#budget": perpindahannya hanya di halaman ini, dan BudgetForm membuka formulirnya.
          href?.startsWith("#") ? (
            <a key={text} href={href} className={chip}>
              {text}
            </a>
          ) : (
            <Link key={text} href={href ?? `/chat?q=${encodeURIComponent(text)}`} className={chip}>
              {text}
            </Link>
          ),
        )}
      </div>
    </section>
  );
}
