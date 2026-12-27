import { z } from "zod";
import { getDb, inTurn } from "@/lib/db";
import type { T } from "@/lib/i18n/translate";
import { amountInput, isUuid, type EntryResult } from "./entry";

// Tabungan. Tidak ada uang yang dipindahkan: semuanya hanya catatan. Setoran disimpan positif, penarikan negatif.

const savingInput = z.object({
  kind: z.enum(["deposit", "withdraw"]),
  amount: amountInput,
  note: z.string().trim().max(100).default(""),
});

export async function recordSaving(userId: string, input: unknown, t: T): Promise<EntryResult> {
  const parsed = savingInput.safeParse(input);
  if (!parsed.success) return { error: t("Isi nominal antara Rp1 dan Rp1.000.000.000.") };
  const { kind, amount, note } = parsed.data;

  try {
    // Saldo diperiksa dan dicatat bergiliran, supaya dua penarikan bersamaan tidak membuat saldo minus.
    return await inTurn(getDb(), userId, async (tx): Promise<EntryResult> => {
      const balance = (await tx.saving.aggregate({ where: { userId }, _sum: { amount: true } }))._sum.amount ?? 0;
      if (kind === "withdraw" && amount > balance) return { error: t("Penarikan melebihi saldo tabungan.") };
      await tx.saving.create({ data: { userId, amount: kind === "deposit" ? amount : -amount, note } });
      return { ok: kind === "deposit" ? t("Setoran tercatat.") : t("Penarikan tercatat.") };
    });
  } catch (e) {
    console.error("recordSaving error", e);
    return { error: t("Gagal menyimpan. Coba lagi.") };
  }
}

/** null bila id-nya bukan id yang sah. */
export async function removeSaving(userId: string, id: unknown, t: T): Promise<EntryResult | null> {
  if (!isUuid(id)) return null;
  try {
    return await inTurn(getDb(), userId, async (tx): Promise<EntryResult> => {
      const row = await tx.saving.findFirst({ where: { id, userId } });
      // Sudah dihapus dari tab atau HP lain: hasil akhirnya sama.
      if (!row) return { ok: t("Catatan dihapus.") };
      const balance = (await tx.saving.aggregate({ where: { userId }, _sum: { amount: true } }))._sum.amount ?? 0;
      // Menghapus setoran tidak boleh membuat saldo minus.
      if (balance - row.amount < 0) return { error: t("Setoran ini sudah terpakai oleh penarikan, jadi tidak bisa dihapus.") };
      await tx.saving.deleteMany({ where: { id: row.id, userId } });
      return { ok: t("Catatan dihapus.") };
    });
  } catch (e) {
    console.error("removeSaving error", e);
    return { error: t("Gagal menghapus. Coba lagi.") };
  }
}
