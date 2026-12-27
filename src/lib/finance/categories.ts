import { z } from "zod";
import { getDb } from "@/lib/db";
import { tr, type T } from "@/lib/i18n/translate";
import { CATEGORY_EMOJIS, MAX_CUSTOM_CATEGORIES, RESERVED_CATEGORY_NAMES } from "./category-style";
import { isUuid, type EntryResult } from "./entry";
import { isDefaultCategory } from "./queries";

// Kategori kustom milik pengguna. Setiap query menyaring userId karena Prisma melewati RLS.
// Kategori bawaan tidak bisa diubah atau dihapus: beberapa fitur (tagihan, AI) bergantung pada namanya.

const categoryInput = z.object({
  id: z.string().uuid().optional(),
  name: z
    .string()
    .transform((s) => s.replace(/\s+/g, " ").trim())
    .pipe(
      z
        .string()
        .min(2, tr("Nama kategori minimal 2 karakter"))
        .max(24, tr("Nama kategori maksimal 24 karakter"))
        .regex(/^[\p{L}\p{N} &'./()+-]+$/u, tr("Nama kategori hanya boleh huruf, angka, spasi, dan tanda & ' . / ( ) + -")),
    ),
  kind: z.enum(["EXPENSE", "INCOME"]),
  emoji: z.enum(CATEGORY_EMOJIS),
});

/** Kategori kustom dengan jumlah transaksinya, dan kategori bawaan. */
export async function categoryLists(userId: string) {
  const db = getDb();
  const [categories, counts] = await Promise.all([
    db.category.findMany({ where: { userId }, orderBy: { name: "asc" }, select: { id: true, name: true, kind: true, emoji: true } }),
    db.transaction.groupBy({ by: ["categoryId"], where: { userId, categoryId: { not: null } }, _count: { _all: true } }),
  ]);
  const countOf = new Map(counts.map((c) => [c.categoryId, c._count._all]));
  return {
    custom: categories.filter((c) => !isDefaultCategory(c.name)).map((c) => ({ ...c, count: countOf.get(c.id) ?? 0 })),
    builtIn: categories.filter((c) => isDefaultCategory(c.name)),
  };
}

/** Tambah kategori kustom, atau ubah nama dan emojinya bila `id` diisi. */
export async function storeCategory(userId: string, input: unknown, t: T): Promise<EntryResult> {
  const parsed = categoryInput.safeParse(input);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message;
    return { error: message ? t(message) : t("Periksa lagi isian kategori.") };
  }
  const { id, name, kind, emoji } = parsed.data;
  if (RESERVED_CATEGORY_NAMES.includes(name.toLowerCase())) return { error: t("Nama itu dipakai aplikasi. Pilih nama lain.") };

  const db = getDb();
  try {
    const clash = await db.category.findFirst({
      where: { userId, name: { equals: name, mode: "insensitive" }, ...(id ? { NOT: { id } } : {}) },
      select: { id: true },
    });
    if (clash) return { error: t("Sudah ada kategori dengan nama itu.") };

    if (id) {
      const existing = await db.category.findFirst({ where: { id, userId }, select: { name: true } });
      if (!existing || isDefaultCategory(existing.name)) return { error: t("Kategori tidak ditemukan.") };
      await db.category.update({ where: { id, userId }, data: { name, emoji } });
      return { ok: t("Kategori diperbarui.") };
    }

    const names = (await db.category.findMany({ where: { userId }, select: { name: true } })).map((c) => c.name);
    if (names.filter((n) => !isDefaultCategory(n)).length >= MAX_CUSTOM_CATEGORIES) {
      return { error: t("Maksimal {max} kategori kustom. Hapus salah satu dulu.", { max: MAX_CUSTOM_CATEGORIES }) };
    }
    await db.category.create({ data: { userId, name, kind, emoji } });
    return { ok: t("Kategori ditambahkan.") };
  } catch (e) {
    console.error("storeCategory error", e);
    return { error: t("Kategori belum bisa disimpan. Coba lagi.") };
  }
}

export async function removeCategory(userId: string, id: unknown, t: T): Promise<EntryResult> {
  if (!isUuid(id)) return { error: t("Kategori tidak ditemukan.") };

  const db = getDb();
  try {
    const existing = await db.category.findFirst({ where: { id, userId }, select: { name: true } });
    if (!existing || isDefaultCategory(existing.name)) return { error: t("Kategori tidak ditemukan.") };
    // Transaksinya tetap ada dan menjadi "Tanpa kategori"; budget kategori ini ikut terhapus.
    await db.category.delete({ where: { id, userId } });
    return { ok: t("Kategori dihapus. Transaksinya tetap ada tanpa kategori.") };
  } catch (e) {
    console.error("removeCategory error", e);
    return { error: t("Kategori belum bisa dihapus. Coba lagi.") };
  }
}
