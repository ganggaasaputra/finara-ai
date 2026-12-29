import { z } from "zod";
import { currentMonth, formatRupiah, isMonth, monthRange, shiftMonth } from "@/lib/dates";
import { getDb, inTurn, type Db } from "@/lib/db";
import type { T } from "@/lib/i18n/translate";
import { CATEGORY_EMOJIS } from "./category-style";
import { isUuid, type EntryResult } from "./entry";
import { GOAL_NAME_MAX, goalItem, MAX_GOAL_AMOUNT, MAX_GOALS, type GoalItem } from "./goal-plan";
import { moveRows, potBalance } from "./savings";

// Target keuangan. Uangnya adalah setoran tabungan yang ditandai untuk target itu, jadi saldo tabungan selalu
// sama dengan tabungan umum ditambah isi semua target.

/** Yang dikerjakan dulu di atas: tenggat terdekat, lalu yang tanpa tenggat, lalu yang sudah tercapai. */
const ORDER: Record<GoalItem["state"], number> = { late: 0, behind: 1, onTrack: 1, open: 2, reached: 3, finished: 4 };
const byUrgency = (a: GoalItem, b: GoalItem) => ORDER[a.state] - ORDER[b.state] || (a.dueMonth ?? "").localeCompare(b.dueMonth ?? "");

/** Semua target pengguna dan isinya, ditambah tabungan yang belum ditujukan ke target mana pun. */
export async function goalsStatus(db: Db, userId: string, month = currentMonth()) {
  const { start, end } = monthRange(month);
  const [rows, totals, inMonth] = await Promise.all([
    db.goal.findMany({ where: { userId }, orderBy: { createdAt: "asc" } }),
    db.saving.groupBy({ by: ["goalId"], where: { userId }, _sum: { amount: true } }),
    db.saving.findMany({ where: { userId, goalId: { not: null }, createdAt: { gte: start, lt: end } }, select: { goalId: true, amount: true, createdAt: true } }),
  ]);
  const total = (id: string | null) => totals.find((r) => r.goalId === id)?._sum.amount ?? 0;
  // Isi awal dicatat pada saat yang sama dengan targetnya. Itu modal, bukan setoran bulan ini.
  const added = (g: (typeof rows)[number]) => inMonth.reduce((sum, s) => (s.goalId === g.id && s.createdAt.getTime() !== g.createdAt.getTime() ? sum + s.amount : sum), 0);
  const items = rows.map((g) => goalItem(g, total(g.id), added(g), month)).sort(byUrgency);
  return {
    items,
    /** Tabungan umum, di luar semua target. */
    general: total(null),
    balance: totals.reduce((sum, r) => sum + (r._sum.amount ?? 0), 0),
    /** Setoran per bulan untuk semua target yang punya tenggat, dan bagian bulan ini yang belum disetor. */
    perMonth: items.reduce((sum, g) => sum + (g.monthly ?? 0), 0),
    dueNow: items.reduce((sum, g) => sum + g.dueNow, 0),
  };
}

const goalInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(GOAL_NAME_MAX),
  emoji: z.enum(CATEGORY_EMOJIS as [string, ...string[]]).nullish(),
  target: z.coerce.number().int().min(1000).max(MAX_GOAL_AMOUNT),
  dueMonth: z.string().refine(isMonth).nullish(),
  /** Hanya untuk target baru: bagian dari tabungan umum yang langsung dipindahkan ke sini. */
  fromSavings: z.coerce.number().int().min(0).max(MAX_GOAL_AMOUNT).default(0),
});

export async function storeGoal(userId: string, input: unknown, t: T): Promise<EntryResult> {
  const parsed = goalInput.safeParse(input);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    if (field === "target") return { error: t("Nominal target antara Rp1.000 dan {max}.", { max: formatRupiah(MAX_GOAL_AMOUNT) }) };
    return { error: field === "name" ? t("Nama target 2-{max} karakter.", { max: GOAL_NAME_MAX }) : t("Periksa lagi isiannya.") };
  }
  const { id, name, target, fromSavings } = parsed.data;
  const emoji = parsed.data.emoji ?? null;
  const dueMonth = parsed.data.dueMonth ?? null;
  const month = currentMonth();

  try {
    return await inTurn(getDb(), userId, async (tx): Promise<EntryResult> => {
      const before = id ? await tx.goal.findFirst({ where: { id, userId, finishedAt: null } }) : null;
      if (id && !before) return { error: t("Target tidak ditemukan. Muat ulang halaman ini.") };
      // Tenggat yang sudah lewat boleh tetap ada saat mengubah hal lain, tetapi tidak bisa dipilih lagi.
      if (dueMonth && dueMonth !== before?.dueMonth && (dueMonth < month || dueMonth > shiftMonth(month, 360))) {
        return { error: t("Pilih bulan mulai dari bulan ini.") };
      }
      if (before) {
        await tx.goal.update({ where: { id: before.id, userId }, data: { name, emoji, target, dueMonth } });
        return { ok: t("Target {name} diperbarui.", { name }) };
      }

      const active = await tx.goal.count({ where: { userId, finishedAt: null } });
      if (active >= MAX_GOALS) return { error: t("Maksimal {max} target berjalan. Selesaikan atau hapus salah satu dulu.", { max: MAX_GOALS }) };
      if (fromSavings > 0 && fromSavings > (await potBalance(tx, userId, null))) return { error: t("Tabungan umummu tidak sebanyak itu.") };
      const createdAt = new Date();
      const goal = await tx.goal.create({ data: { userId, name, emoji, target, dueMonth, createdAt } });
      if (fromSavings > 0) await tx.saving.createMany({ data: moveRows(userId, goal, fromSavings, createdAt) });
      return { ok: t("Target {name} dibuat.", { name }) };
    });
  } catch (e) {
    console.error("storeGoal error", e);
    return { error: t("Gagal menyimpan. Coba lagi.") };
  }
}

/** Hapus target. Uangnya kembali ke tabungan umum, jadi saldo tabungan tidak berubah. Riwayatnya tetap menyebut nama targetnya. */
export async function removeGoal(userId: string, id: unknown, t: T): Promise<EntryResult> {
  if (!isUuid(id)) return { error: t("Target tidak ditemukan. Muat ulang halaman ini.") };
  try {
    return await inTurn(getDb(), userId, async (tx): Promise<EntryResult> => {
      const goal = await tx.goal.findFirst({ where: { id, userId }, select: { name: true } });
      // Sudah dihapus dari tab atau HP lain: hasil akhirnya sama.
      if (!goal) return { ok: t("Target dihapus.") };
      // Setoran langsung menjadi tabungan umum. Pemindahan dari tabungan umum dibatalkan, jadi kedua barisnya dihapus.
      const own = await tx.saving.findMany({ where: { userId, goalId: id }, select: { id: true, amount: true, createdAt: true } });
      const others = await tx.saving.findMany({ where: { userId, goalId: null, createdAt: { in: own.map((s) => s.createdAt) } }, select: { id: true, amount: true, createdAt: true } });
      const pairs = own.flatMap((s) => {
        const other = others.find((o) => o.createdAt.getTime() === s.createdAt.getTime() && o.amount === -s.amount);
        return other ? [s.id, other.id] : [];
      });
      if (pairs.length > 0) await tx.saving.deleteMany({ where: { userId, id: { in: pairs } } });
      await tx.saving.updateMany({ where: { userId, goalId: id, note: "" }, data: { note: goal.name } });
      await tx.goal.deleteMany({ where: { id, userId } });
      return { ok: t("Target dihapus.") };
    });
  } catch (e) {
    console.error("removeGoal error", e);
    return { error: t("Gagal menghapus. Coba lagi.") };
  }
}

/** Target yang sudah tercapai dan dananya dipakai: isinya ditarik seluruhnya, lalu targetnya pindah ke daftar selesai. */
export async function finishGoal(userId: string, id: unknown, t: T): Promise<EntryResult> {
  if (!isUuid(id)) return { error: t("Target tidak ditemukan. Muat ulang halaman ini.") };
  try {
    return await inTurn(getDb(), userId, async (tx): Promise<EntryResult> => {
      const goal = await tx.goal.findFirst({ where: { id, userId } });
      if (!goal) return { error: t("Target tidak ditemukan. Muat ulang halaman ini.") };
      if (goal.finishedAt) return { ok: t("Target {name} selesai. Selamat!", { name: goal.name }) };
      const saved = await potBalance(tx, userId, goal.id);
      if (saved < goal.target) return { error: t("Target ini belum tercapai.") };
      await tx.saving.create({ data: { userId, amount: -saved, note: "", goalId: goal.id, used: true } });
      await tx.goal.update({ where: { id: goal.id, userId }, data: { finishedAt: new Date() } });
      return { ok: t("Target {name} selesai. Selamat!", { name: goal.name }) };
    });
  } catch (e) {
    console.error("finishGoal error", e);
    return { error: t("Gagal menyimpan. Coba lagi.") };
  }
}
