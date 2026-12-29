import { z } from "zod";
import { formatRupiah } from "@/lib/dates";
import { getDb, inTurn, type Tx } from "@/lib/db";
import type { T } from "@/lib/i18n/translate";
import { amountInput, isUuid, type EntryResult } from "./entry";

// Tabungan. Tidak ada uang yang dipindahkan: semuanya hanya catatan. Setoran disimpan positif, penarikan negatif.
// Isinya terbagi: tabungan umum (tanpa target) dan isi tiap target. Penarikan hanya mengambil dari bagiannya sendiri.

const savingInput = z.object({
  kind: z.enum(["deposit", "withdraw"]),
  amount: amountInput,
  note: z.string().trim().max(100).default(""),
  goalId: z.string().uuid().nullish(),
  /** Pindahkan antara tabungan umum dan target, jadi saldo tabungan tidak berubah. */
  move: z.boolean().default(false),
});

/** Isi satu bagian tabungan: sebuah target, atau tabungan umum bila `goalId` null. */
export async function potBalance(tx: Tx, userId: string, goalId: string | null) {
  return (await tx.saving.aggregate({ where: { userId, goalId }, _sum: { amount: true } }))._sum.amount ?? 0;
}

/**
 * Uang yang pindah dari tabungan umum ke target, atau sebaliknya bila `amount` negatif: dua baris dengan waktu yang sama
 * persis. Dari waktu itulah pasangannya dikenali saat salah satunya dihapus.
 */
export const moveRows = (userId: string, goal: { id: string; name: string }, amount: number, createdAt: Date) => [
  { userId, amount: -amount, note: goal.name, createdAt },
  { userId, amount, note: "", goalId: goal.id, createdAt },
];

/** Catatan tabungan untuk ditampilkan. Dari sebuah pemindahan cukup sisi targetnya, karena saldo tabungannya tidak berubah. */
export const shownSavings = <R extends { id: string; amount: number; createdAt: Date; goal: { name: string } | null }>(rows: R[]) =>
  rows.flatMap((s) => {
    const moved = rows.some((o) => o.id !== s.id && o.createdAt.getTime() === s.createdAt.getTime() && o.amount === -s.amount);
    return moved && !s.goal ? [] : [{ ...s, moved }];
  });

export async function recordSaving(userId: string, input: unknown, t: T): Promise<EntryResult> {
  const parsed = savingInput.safeParse(input);
  if (!parsed.success) return { error: t("Isi nominal antara Rp1 dan Rp1.000.000.000.") };
  try {
    // Saldo diperiksa dan dicatat bergiliran, supaya dua penarikan bersamaan tidak membuat saldo minus.
    return await inTurn(getDb(), userId, (tx) => applySaving(tx, userId, parsed.data, t));
  } catch (e) {
    console.error("recordSaving error", e);
    return { error: t("Gagal menyimpan. Coba lagi.") };
  }
}

/** Satu setoran atau penarikan. Dipanggil di dalam `inTurn`, karena saldonya diperiksa dulu sebelum ditulis. */
export async function applySaving(tx: Tx, userId: string, { kind, amount, note, move, goalId = null }: z.infer<typeof savingInput>, t: T, at = new Date()): Promise<EntryResult> {
  const goal = goalId ? await tx.goal.findFirst({ where: { id: goalId, userId, finishedAt: null } }) : null;
  if (goalId && !goal) return { error: t("Target tidak ditemukan. Muat ulang halaman ini.") };
  const balance = await potBalance(tx, userId, goalId);
  if (kind === "withdraw" && amount > balance) {
    if (goal) return { error: t("Isi target {name} hanya {amount}.", { name: goal.name, amount: formatRupiah(balance) }) };
    const inGoals = (await tx.saving.aggregate({ where: { userId, goalId: { not: null } }, _sum: { amount: true } }))._sum.amount ?? 0;
    return {
      error: inGoals > 0 ? t("Tabungan umummu hanya {amount}. Sisanya ada di Target, jadi tariklah dari sana.", { amount: formatRupiah(balance) }) : t("Penarikan melebihi saldo tabungan."),
    };
  }
  const signed = kind === "deposit" ? amount : -amount;
  if (goal && move) {
    if (kind === "deposit" && amount > (await potBalance(tx, userId, null))) return { error: t("Tabungan umummu tidak sebanyak itu.") };
    await tx.saving.createMany({ data: moveRows(userId, goal, signed, at) });
    if (kind === "withdraw") return { ok: t("{amount} kembali ke tabungan umum.", { amount: formatRupiah(amount) }) };
  } else {
    await tx.saving.create({ data: { userId, amount: signed, note, goalId, createdAt: at } });
  }
  if (!goal) return { ok: kind === "deposit" ? t("Setoran tercatat.") : t("Penarikan tercatat.") };

  if (kind === "withdraw") return { ok: t("Penarikan dari {name} tercatat.", { name: goal.name }) };
  const saved = balance + amount;
  return {
    ok:
      saved < goal.target
        ? t("Setoran ke {name} tercatat. Kurang {left} lagi.", { name: goal.name, left: formatRupiah(goal.target - saved) })
        : t("Setoran tercatat, dan target {name} tercapai. Selamat!", { name: goal.name }),
  };
}

/** null bila id-nya bukan id yang sah. */
export async function removeSaving(userId: string, id: unknown, t: T): Promise<EntryResult | null> {
  if (!isUuid(id)) return null;
  try {
    return await inTurn(getDb(), userId, async (tx): Promise<EntryResult> => {
      const row = await tx.saving.findFirst({ where: { id, userId } });
      // Sudah dihapus dari tab atau HP lain: hasil akhirnya sama.
      if (!row) return { ok: t("Catatan dihapus.") };
      // Pemindahan tercatat dua baris; keduanya dibatalkan bersama supaya saldonya tetap benar.
      const pair = await tx.saving.findFirst({ where: { userId, id: { not: row.id }, createdAt: row.createdAt, amount: -row.amount } });
      for (const r of pair ? [row, pair] : [row]) {
        // Menghapus setoran tidak boleh membuat bagiannya minus.
        if ((await potBalance(tx, userId, r.goalId)) - r.amount < 0) return { error: t("Setoran ini sudah terpakai oleh penarikan, jadi tidak bisa dihapus.") };
      }
      await tx.saving.deleteMany({ where: { id: { in: pair ? [row.id, pair.id] : [row.id] }, userId } });
      // Penarikan penutup sebuah target dibatalkan: uangnya kembali, jadi targetnya berjalan lagi.
      if (row.goalId && row.amount < 0) await tx.goal.updateMany({ where: { id: row.goalId, userId, finishedAt: { not: null } }, data: { finishedAt: null } });
      return { ok: pair ? t("Pemindahan dibatalkan.") : t("Catatan dihapus.") };
    });
  } catch (e) {
    console.error("removeSaving error", e);
    return { error: t("Gagal menghapus. Coba lagi.") };
  }
}
