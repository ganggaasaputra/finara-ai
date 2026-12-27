import { categoryLists, storeCategory } from "@/lib/finance/categories";
import { CATEGORY_EMOJI_GROUPS, categoryEmoji, MAX_CUSTOM_CATEGORIES } from "@/lib/finance/category-style";
import { mobileRoute, readBody, reply, replyResult } from "@/lib/mobile-api";

// Kategori kustom dan bawaan, pilihan emojinya, dan menyimpan kategori kustom.
//   GET  /api/mobile/categories
//   POST /api/mobile/categories  { id?, name, kind, emoji }

export const GET = mobileRoute(async ({ user, t }) => {
  const { custom, builtIn } = await categoryLists(user.id);
  return reply({
    custom,
    builtIn: builtIn.map((c) => ({ id: c.id, name: t(c.name), emoji: categoryEmoji(c.name, c.emoji) })),
    emojis: CATEGORY_EMOJI_GROUPS.map((g) => ({ label: t(g.label), emojis: g.emojis })),
    max: MAX_CUSTOM_CATEGORIES,
  });
});

export const POST = mobileRoute(async ({ user, request, t }) => replyResult(await storeCategory(user.id, await readBody(request), t), t));
