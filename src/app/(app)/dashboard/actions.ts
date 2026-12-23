"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { currentMonth } from "@/lib/dates";

const input = z.object({
  categoryId: z.string().uuid(),
  limit: z.coerce.number().int().positive().max(1_000_000_000),
});

/** Tetapkan (atau ubah) budget sebuah kategori pengeluaran untuk bulan berjalan. */
export async function setBudget(formData: FormData) {
  const user = await requireUser();
  const parsed = input.safeParse({
    categoryId: formData.get("categoryId"),
    limit: formData.get("limit"),
  });
  if (!parsed.success) return;

  const db = getDb();
  // Pastikan kategori milik user ini dan berjenis pengeluaran.
  const cat = await db.category.findFirst({
    where: { id: parsed.data.categoryId, userId: user.id, kind: "EXPENSE" },
  });
  if (!cat) return;

  const month = currentMonth();
  await db.budget.upsert({
    where: { userId_categoryId_month: { userId: user.id, categoryId: cat.id, month } },
    update: { limit: parsed.data.limit },
    create: { userId: user.id, categoryId: cat.id, month, limit: parsed.data.limit },
  });
  revalidatePath("/dashboard");
}
