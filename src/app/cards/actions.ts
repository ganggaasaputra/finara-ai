"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { BRANDS } from "@/lib/card";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n/server";

const MAX_CARDS = 10;

// Sengaja tidak menerima nomor lengkap, masa berlaku, atau CVC.
const cardSchema = z.object({
  holderName: z.string().trim().min(2).max(60),
  brand: z.enum(BRANDS),
  last4: z.string().regex(/^\d{4}$/),
});

export async function addCard(input: z.input<typeof cardSchema>): Promise<{ error?: string }> {
  const t = await getT();
  const user = await requireUser();
  const parsed = cardSchema.safeParse(input);
  if (!parsed.success) return { error: t("Data kartu tidak valid.") };

  const db = getDb();
  try {
    if ((await db.card.count({ where: { userId: user.id } })) >= MAX_CARDS) {
      return { error: t("Maksimal {max} kartu. Hapus salah satu dulu.", { max: MAX_CARDS }) };
    }
    await db.card.create({ data: { userId: user.id, ...parsed.data } });
  } catch {
    return { error: t("Kartu belum bisa disimpan. Coba lagi.") };
  }
  revalidatePath("/cards");
  return {};
}

export async function deleteCard(id: string): Promise<{ error?: string }> {
  const t = await getT();
  const user = await requireUser();
  const db = getDb();
  try {
    // userId ikut disaring supaya kartu orang lain tidak bisa dihapus.
    await db.card.deleteMany({ where: { id: String(id), userId: user.id } });
  } catch {
    return { error: t("Kartu belum bisa dihapus. Coba lagi.") };
  }
  revalidatePath("/cards");
  return {};
}
