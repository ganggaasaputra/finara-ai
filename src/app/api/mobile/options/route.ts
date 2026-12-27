import { currentDate } from "@/lib/dates";
import { categoryEmoji } from "@/lib/finance/category-style";
import { savingBalance } from "@/lib/finance/history";
import { listSources, recentNotes } from "@/lib/finance/queries";
import { mobileRoute, reply } from "@/lib/mobile-api";

// Pilihan untuk semua formulir mencatat di aplikasi HP.
//   GET /api/mobile/options

export const GET = mobileRoute(async ({ user, db, t }) => {
  const [categories, sources, recents, savings] = await Promise.all([
    db.category.findMany({ where: { userId: user.id }, orderBy: { name: "asc" }, select: { id: true, name: true, kind: true, emoji: true } }),
    listSources(db, user.id),
    recentNotes(db, user.id),
    savingBalance(db, user.id),
  ]);
  return reply({
    // Hari ini menurut WIB, karena jam di HP bisa berbeda.
    today: currentDate(),
    // `key` nama aslinya, untuk mencocokkan tebakan kategori. `name` yang ditampilkan.
    categories: categories.map((c) => ({ ...c, key: c.name, name: t(c.name), emoji: categoryEmoji(c.name, c.emoji) })),
    sources,
    recents,
    savings,
  });
});
