"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { CATEGORY_COLORS, CATEGORY_EMOJIS, MAX_CUSTOM_CATEGORIES, RESERVED_CATEGORY_NAMES } from "@/lib/finance/category-style";
import { isDefaultCategory } from "@/lib/finance/queries";
import { getT } from "@/lib/i18n/server";
import { tr } from "@/lib/i18n/translate";

// Kategori kustom milik pengguna. Setiap query menyaring userId karena Prisma melewati RLS.
// Kategori bawaan tidak bisa diubah atau dihapus: beberapa fitur (tagihan, AI) bergantung pada namanya.

const BASE = "/account/categories";

/** Muat ulang halaman yang menampilkan kategori, lalu kembali ke daftar dengan pesan. */
function done(result: { ok?: string; error?: string }, keep = ""): never {
  for (const path of [BASE, "/dashboard", "/transactions", "/spending", "/pay"]) revalidatePath(path);
  const query = result.error
    ? [keep, `error=${encodeURIComponent(result.error)}`]
    : [`ok=${encodeURIComponent(result.ok ?? "")}`];
  redirect(`${BASE}?${query.filter(Boolean).join("&")}`);
}

const input = z.object({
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
  color: z.enum(CATEGORY_COLORS),
});

export async function saveCategory(formData: FormData) {
  const t = await getT();
  const user = await requireUser();
  const rawId = formData.get("id");
  // Bila gagal, kembali ke form yang sama supaya pengguna bisa memperbaikinya.
  const keep = rawId ? `edit=${encodeURIComponent(String(rawId))}` : "new=1";

  const parsed = input.safeParse({
    id: rawId || undefined,
    name: formData.get("name") ?? "",
    kind: formData.get("kind"),
    emoji: formData.get("emoji"),
    color: formData.get("color"),
  });
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message;
    return done({ error: message ? t(message) : t("Periksa lagi isian kategori.") }, keep);
  }
  const { id, name, kind, emoji, color } = parsed.data;
  if (RESERVED_CATEGORY_NAMES.includes(name.toLowerCase())) {
    return done({ error: t("Nama itu dipakai aplikasi. Pilih nama lain.") }, keep);
  }

  const db = getDb();
  let result: { ok?: string; error?: string };
  try {
    const clash = await db.category.findFirst({
      where: { userId: user.id, name: { equals: name, mode: "insensitive" }, ...(id ? { NOT: { id } } : {}) },
      select: { id: true },
    });
    if (clash) {
      result = { error: t("Sudah ada kategori dengan nama itu.") };
    } else if (id) {
      const existing = await db.category.findFirst({ where: { id, userId: user.id }, select: { name: true } });
      if (!existing || isDefaultCategory(existing.name)) {
        result = { error: t("Kategori tidak ditemukan.") };
      } else {
        await db.category.update({ where: { id }, data: { name, emoji, color } });
        result = { ok: t("Kategori diperbarui.") };
      }
    } else {
      const names = (await db.category.findMany({ where: { userId: user.id }, select: { name: true } })).map((c) => c.name);
      if (names.filter((n) => !isDefaultCategory(n)).length >= MAX_CUSTOM_CATEGORIES) {
        result = { error: t("Maksimal {max} kategori kustom. Hapus salah satu dulu.", { max: MAX_CUSTOM_CATEGORIES }) };
      } else {
        await db.category.create({ data: { userId: user.id, name, kind, emoji, color } });
        result = { ok: t("Kategori ditambahkan.") };
      }
    }
  } catch (e) {
    console.error("saveCategory error", e);
    result = { error: t("Kategori belum bisa disimpan. Coba lagi.") };
  }
  done(result, keep);
}

export async function deleteCategory(formData: FormData) {
  const t = await getT();
  const user = await requireUser();
  const parsed = z.string().uuid().safeParse(formData.get("id"));
  if (!parsed.success) return done({ error: t("Kategori tidak ditemukan.") });

  const db = getDb();
  let result: { ok?: string; error?: string };
  try {
    const existing = await db.category.findFirst({ where: { id: parsed.data, userId: user.id }, select: { name: true } });
    if (!existing || isDefaultCategory(existing.name)) {
      result = { error: t("Kategori tidak ditemukan.") };
    } else {
      // Transaksinya tetap ada dan menjadi "Tanpa kategori"; budget kategori ini ikut terhapus.
      await db.category.delete({ where: { id: parsed.data } });
      result = { ok: t("Kategori dihapus. Transaksinya tetap ada tanpa kategori.") };
    }
  } catch (e) {
    console.error("deleteCategory error", e);
    result = { error: t("Kategori belum bisa dihapus. Coba lagi.") };
  }
  done(result);
}
