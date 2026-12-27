import { categoryEmoji } from "@/lib/finance/category-style";
import { statisticsData, statisticsQuery } from "@/lib/finance/statistics";
import { compactRupiah, shortDateTime } from "@/lib/finance/summary";
import { INTL_TAG } from "@/lib/i18n/config";
import { mobileRoute, reply } from "@/lib/mobile-api";

// Isi Statistik. Label tanggal dan angka ringkas ditulis di sini, karena Intl di HP berbeda-beda hasilnya.
//   GET /api/mobile/stats?tab=keluar|masuk|tagihan|tabungan&bulan=2026-12

export const GET = mobileRoute(async ({ user, db, t, locale, query }) => {
  const tag = INTL_TAG[locale];
  const data = await statisticsData(db, user.id, statisticsQuery(query.get("tab"), query.get("bulan")), t, tag);
  return reply({
    ...data,
    bars: data.bars.map((bar) => ({ ...bar, short: bar.total ? compactRupiah(bar.total, tag) : "" })),
    categories: data.categories.map((c) => ({ ...c, name: t(c.name), emoji: categoryEmoji(c.name, c.emoji) })),
    items: data.items.map(({ at, category, emoji, ...item }) => ({ ...item, emoji: categoryEmoji(category, emoji), when: shortDateTime(at, tag) })),
  });
});
