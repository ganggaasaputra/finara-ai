import type { ReactNode } from "react";
import type { T } from "@/lib/i18n/translate";

/** "2026-12-20" -> "Hari ini" / "Kemarin" / "Minggu, 20 Desember" */
function dayLabel(date: string, today: string, t: T, tag: string) {
  const d = Date.parse(`${date}T00:00:00Z`);
  const now = Date.parse(`${today}T00:00:00Z`);
  if (d === now) return t("Hari ini");
  if (d === now - 86_400_000) return t("Kemarin");
  return new Intl.DateTimeFormat(tag, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(d));
}

type Props<Row> = {
  /** Sudah terurut dari yang terbaru. `date` berformat YYYY-MM-DD menurut WIB. */
  items: Row[];
  today: string;
  t: T;
  tag: string;
  children: (item: Row) => ReactNode;
};

/** Riwayat yang dikelompokkan per hari. */
export function DayGroups<Row extends { id: string; date: string }>({ items, today, t, tag, children }: Props<Row>) {
  const groups: { date: string; items: Row[] }[] = [];
  for (const item of items) {
    const last = groups.at(-1);
    if (last?.date === item.date) last.items.push(item);
    else groups.push({ date: item.date, items: [item] });
  }
  return groups.map((g) => (
    <div key={g.date}>
      <h3 className="px-1 pb-2 pt-4 text-sm font-bold text-muted">{dayLabel(g.date, today, t, tag)}</h3>
      <ul className="card divide-y divide-line px-4">
        {g.items.map((item) => (
          <li key={item.id} className="relative flex items-center gap-3 py-3">
            {children(item)}
          </li>
        ))}
      </ul>
    </div>
  ));
}
