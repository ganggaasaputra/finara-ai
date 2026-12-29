import type { ComponentType } from "react";
import { CheckupIcon, ConsultIcon, GoalIcon, ImportIcon, ReportIcon, ScoreIcon } from "@/components/feature-icons";
import Link from "@/components/link";
import type { IconProps } from "@/components/svg";
import { BudgetIcon, TX_KINDS } from "@/components/ui";
import { tr, type T } from "@/lib/i18n/translate";

const ITEMS: { href: string; label: string; Icon: ComponentType<IconProps> }[] = [
  { href: "/budget", label: tr("Budget"), Icon: BudgetIcon },
  { href: "/goals", label: tr("Target"), Icon: GoalIcon },
  { href: "/transactions?jenis=tagihan#riwayat", label: tr("Tagihan"), Icon: TX_KINDS.tagihan.Icon },
  { href: "/report", label: tr("Laporan"), Icon: ReportIcon },
  { href: "/score", label: tr("Skor"), Icon: ScoreIcon },
  { href: "/checkup", label: tr("Cek Finansial"), Icon: CheckupIcon },
  { href: "/consult", label: tr("Konsultan"), Icon: ConsultIcon },
  { href: "/transactions/import", label: tr("Mutasi"), Icon: ImportIcon },
];

/** Pintu ke semua fitur yang tidak ada di menu utama. HP: 4x2. Layar lebar: satu baris. */
export function FeatureMenu({ t, className = "" }: { t: T; className?: string }) {
  return (
    <nav aria-label={t("Fitur")} className={`card p-2 ${className}`}>
      <ul className="grid grid-cols-4 md:grid-cols-8">
        {ITEMS.map(({ href, label, Icon }) => (
          <li key={href}>
            <Link href={href} className="flex h-full flex-col items-center gap-1.5 rounded-2xl px-1 py-3 text-center text-xs font-medium leading-tight transition hover:bg-accent-soft active:scale-95 active:bg-accent-soft">
              <Icon width={28} height={28} className="shrink-0 text-accent" />
              {t(label)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
