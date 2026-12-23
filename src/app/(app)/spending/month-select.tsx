"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { ChevronIcon } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";

export function MonthSelect({ value, options, tab }: { value: string; options: { value: string; label: string }[]; tab: string }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <label className={`relative inline-block transition-opacity ${pending ? "opacity-60" : ""}`}>
      <select
        aria-label={t("Bulan")}
        value={value}
        onChange={(e) => start(() => router.push(`/spending?tab=${tab}&bulan=${e.target.value}`))}
        className="cursor-pointer appearance-none rounded-full bg-accent-soft py-2 pl-4 pr-9 text-sm font-medium text-accent transition active:scale-95"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronIcon width={14} height={14} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 rotate-90 text-accent" />
    </label>
  );
}
