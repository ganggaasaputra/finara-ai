"use client";

import Link from "@/components/link";
import { TabLens, useTabs } from "@/components/tab-lens";
import { useT } from "@/lib/i18n/provider";
import { TABS, type Tab } from "./tabs";

export function SpendingTabs({ tab: current, month }: { tab: Tab; month: string }) {
  const t = useT();
  const { shown, pending, go } = useTabs(TABS.findIndex((tab) => tab.id === current));

  return (
    <nav aria-label={t("Jenis")} className="card relative grid grid-cols-4">
      <TabLens index={shown} count={TABS.length} pending={pending} gap={5} className="rounded-[19px]" />
      {TABS.map(({ id, label, Icon, tone }, i) => {
        const active = shown === i;
        const href = `/spending?tab=${id}&bulan=${month}`;
        return (
          <Link
            key={id}
            href={href}
            onNavigate={go(i, href)}
            aria-current={id === current ? "page" : undefined}
            className={`relative flex flex-col items-center gap-1.5 rounded-3xl py-3.5 text-[0.6875rem] font-medium tracking-tight transition-[color,scale] duration-300 active:scale-95 min-[400px]:text-xs min-[400px]:tracking-normal md:flex-row md:justify-center md:gap-3 md:text-sm ${
              active ? "font-semibold text-accent" : "text-muted hover:text-ink"
            }`}
          >
            <span className={`grid h-10 w-10 place-items-center rounded-full transition-[scale] duration-300 ${tone} ${active ? "scale-110" : ""}`}>
              <Icon width={22} height={22} />
            </span>
            {t(label)}
          </Link>
        );
      })}
    </nav>
  );
}
