import { z } from "zod";
import type { Db } from "@/lib/db";
import { CATEGORY_EMOJIS } from "./category-style";
import { GOAL_NAME_MAX, MAX_GOAL_AMOUNT } from "./goal-plan";
import { brandOf, METHODS, SOURCE_KINDS } from "./sources";

// Memulihkan data dari file backup (lihat buildBackupJson di export.ts).
//
// Sifatnya HANYA MENAMBAH: baris yang sudah ada tidak diubah atau dihapus, jadi aman dijalankan berulang kali.
// Kebalikannya, hal yang sengaja dihapus setelah backup dibuat akan muncul lagi.
// File backup dianggap tidak tepercaya: semua isinya divalidasi, userId SELALU dari sesi (bukan dari file),
// dan baris hanya dibuat, tidak pernah menimpa, jadi file buatan tidak bisa mengubah data pengguna lain.

const uuid = z.string().uuid();
const date = z.coerce.date().refine((d) => d.getUTCFullYear() >= 2000 && d.getUTCFullYear() <= 2100);
const text = (max: number) => z.string().trim().min(1).max(max);
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

const backupSchema = z.object({
  app: z.literal("Finara AI"),
  version: z.literal(1),
  exportedAt: z.string().max(40),
  // Backup lama belum punya jenis, merek, dan cara bayar: sumber dananya dianggap tunai.
  accounts: z
    .array(
      z.object({
        id: uuid,
        name: text(60),
        kind: z.enum(["cash", ...SOURCE_KINDS]).catch("cash"),
        brand: z.string().max(20).nullish(),
        createdAt: date.optional(),
        archivedAt: date.nullish(),
      }),
    )
    .max(200),
  categories: z
    .array(z.object({ id: uuid, name: text(60), kind: z.enum(["EXPENSE", "INCOME"]), emoji: z.string().max(8).nullish() }))
    .max(500),
  transactions: z
    .array(
      z.object({
        id: uuid,
        accountId: uuid,
        categoryId: uuid.nullable(),
        type: z.enum(["EXPENSE", "INCOME"]),
        amount: z.number().int().min(1).max(1_000_000_000),
        note: z.string().max(500),
        occurredAt: date,
        method: z.enum(METHODS).nullish().catch(null),
        source: z.string().max(20),
      }),
    )
    .max(100_000),
  budgets: z.array(z.object({ categoryId: uuid, month, limit: z.number().int().min(0).max(1_000_000_000) })).max(20_000), // 0 = budget yang dihapus
  // Backup lama belum punya target: semua tabungannya menjadi tabungan umum.
  goals: z
    .array(
      z.object({
        id: uuid,
        name: text(GOAL_NAME_MAX),
        emoji: z.string().max(8).nullish(),
        target: z.number().int().min(1).max(MAX_GOAL_AMOUNT),
        dueMonth: month.nullish(),
        createdAt: date,
        finishedAt: date.nullish(),
      }),
    )
    .max(1_000)
    .default([]),
  savings: z
    .array(z.object({ id: uuid, amount: z.number().int().min(-1_000_000_000).max(1_000_000_000), note: z.string().max(500), goalId: uuid.nullish(), used: z.boolean().default(false), createdAt: date }))
    .max(50_000),
  bills: z
    .array(
      z.object({
        id: uuid,
        name: text(100),
        amount: z.number().int().min(1).max(1_000_000_000),
        dueDay: z.number().int().min(1).max(31),
        paidMonth: month.nullable(),
        totalMonths: z.number().int().min(2).max(120).nullable(),
        paidCount: z.number().int().min(0).max(120),
      }),
    )
    .max(5_000),
});

type Backup = z.infer<typeof backupSchema>;

export type RestoreCounts = {
  accounts: number;
  categories: number;
  transactions: number;
  budgets: number;
  goals: number;
  savings: number;
  bills: number;
};

/** null bila bukan JSON, bukan backup Finara AI, atau isinya tidak valid. */
export function parseBackup(raw: string): Backup | null {
  try {
    const parsed = backupSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export const totalCount = (c: RestoreCounts) => c.accounts + c.categories + c.transactions + c.budgets + c.goals + c.savings + c.bills;

function chunk<T>(items: T[], size = 1000): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** id yang sudah ada di database (milik siapa pun, supaya id milik pengguna lain tidak ikut dibuat). */
async function takenIds(ids: string[], find: (part: string[]) => Promise<{ id: string }[]>) {
  const taken = new Set<string>();
  for (const part of chunk(ids)) for (const row of await find(part)) taken.add(row.id);
  return taken;
}

/** Asal transaksi yang dikenal aplikasi: form manual, AI, Catat bayar yang dulu ada ("payment"), dan tombol Bayar tagihan ("bill"). */
const SOURCES = ["manual", "ai-text", "ai-receipt", "ai-statement", "payment", "bill"];

/**
 * Hitung (dryRun) atau jalankan pemulihan. Sumber dana dan kategori dicocokkan dengan yang sudah ada lewat id lalu nama;
 * transaksi, target, tabungan, dan tagihan lewat id; budget lewat pasangan kategori dan bulan.
 */
export async function restoreBackup(db: Db, userId: string, backup: Backup, dryRun: boolean): Promise<RestoreCounts> {
  const [accounts, categories, budgets, goals] = await Promise.all([
    db.account.findMany({ where: { userId }, orderBy: { createdAt: "asc" }, select: { id: true, name: true, kind: true } }),
    db.category.findMany({ where: { userId }, select: { id: true, name: true } }),
    db.budget.findMany({ where: { userId }, select: { categoryId: true, month: true } }),
    db.goal.findMany({ where: { userId }, select: { id: true } }),
  ]);

  // Sumber dana: id di backup -> id di database ini. Dompet tunai hanya satu, jadi yang di backup menjadi yang sudah ada.
  const accountMap = new Map<string, string>();
  const newAccounts: { id: string; userId: string; name: string; kind: string; brand?: string | null; createdAt?: Date; archivedAt?: Date | null }[] = [];
  let cash = accounts.find((x) => x.kind === "cash")?.id;
  if (!cash) {
    cash = crypto.randomUUID();
    newAccounts.push({ id: cash, userId, name: "Dompet", kind: "cash" });
  }
  for (const a of backup.accounts) {
    if (a.kind === "cash") {
      accountMap.set(a.id, cash);
      continue;
    }
    const same = (x: { name: string; kind: string }) => x.name === a.name && x.kind === a.kind;
    const hit = accounts.find((x) => x.id === a.id) ?? accounts.find(same) ?? newAccounts.find(same);
    if (hit) accountMap.set(a.id, hit.id);
    else {
      const id = crypto.randomUUID();
      const brand = brandOf(a.brand)?.kind === a.kind ? a.brand : null;
      newAccounts.push({ id, userId, name: a.name, kind: a.kind, brand, createdAt: a.createdAt, archivedAt: a.archivedAt });
      accountMap.set(a.id, id);
    }
  }

  // Kategori. Emojinya hanya dipakai bila ada di daftar pilihan aplikasi.
  const categoryMap = new Map<string, string>();
  const newCategories: { id: string; userId: string; name: string; kind: "EXPENSE" | "INCOME"; emoji: string | null }[] = [];
  for (const c of backup.categories) {
    const hit = categories.find((x) => x.id === c.id) ?? categories.find((x) => x.name === c.name) ?? newCategories.find((x) => x.name === c.name);
    if (hit) categoryMap.set(c.id, hit.id);
    else {
      const emoji = CATEGORY_EMOJIS.find((e) => e === c.emoji) ?? null;
      const id = crypto.randomUUID();
      newCategories.push({ id, userId, name: c.name, kind: c.kind, emoji });
      categoryMap.set(c.id, id);
    }
  }

  // Transaksi, target, tabungan, tagihan: dilewati bila id-nya sudah ada.
  const uniqueById = <T extends { id: string }>(rows: T[]) => [...new Map(rows.map((r) => [r.id, r])).values()];
  const txRows = uniqueById(backup.transactions);
  const savingRows = uniqueById(backup.savings);
  const billRows = uniqueById(backup.bills);
  const goalRows = uniqueById(backup.goals);
  const [txTaken, savingTaken, billTaken, goalTaken] = await Promise.all([
    takenIds(txRows.map((r) => r.id), (ids) => db.transaction.findMany({ where: { id: { in: ids } }, select: { id: true } })),
    takenIds(savingRows.map((r) => r.id), (ids) => db.saving.findMany({ where: { id: { in: ids } }, select: { id: true } })),
    takenIds(billRows.map((r) => r.id), (ids) => db.bill.findMany({ where: { id: { in: ids } }, select: { id: true } })),
    takenIds(goalRows.map((r) => r.id), (ids) => db.goal.findMany({ where: { id: { in: ids } }, select: { id: true } })),
  ]);

  const newTransactions = txRows
    .filter((r) => !txTaken.has(r.id))
    .map((r) => ({
      id: r.id,
      userId,
      accountId: accountMap.get(r.accountId) ?? cash,
      categoryId: r.categoryId ? (categoryMap.get(r.categoryId) ?? null) : null,
      type: r.type,
      amount: r.amount,
      note: r.note,
      occurredAt: r.occurredAt,
      method: r.method,
      source: SOURCES.includes(r.source) ? r.source : "manual",
    }));
  const newGoals = goalRows
    .filter((r) => !goalTaken.has(r.id))
    .map((r) => ({
      id: r.id,
      userId,
      name: r.name,
      emoji: CATEGORY_EMOJIS.find((e) => e === r.emoji) ?? null,
      target: r.target,
      dueMonth: r.dueMonth ?? null,
      createdAt: r.createdAt,
      finishedAt: r.finishedAt ?? null,
    }));
  // Hanya target milik pengguna ini yang boleh diisi. Selain itu, setorannya menjadi tabungan umum.
  const goalIds = new Set([...goals, ...newGoals].map((g) => g.id));
  const newSavings = savingRows
    .filter((r) => !savingTaken.has(r.id))
    .map((r) => ({ id: r.id, userId, amount: r.amount, note: r.note, goalId: r.goalId && goalIds.has(r.goalId) ? r.goalId : null, used: r.used, createdAt: r.createdAt }));
  const newBills = billRows
    .filter((r) => !billTaken.has(r.id))
    .map((r) => ({ id: r.id, userId, name: r.name, amount: r.amount, dueDay: r.dueDay, paidMonth: r.paidMonth, totalMonths: r.totalMonths, paidCount: r.paidCount }));

  // Budget: satu per kategori per bulan.
  const haveBudget = new Set(budgets.map((b) => `${b.categoryId}|${b.month}`));
  const newBudgets: { userId: string; categoryId: string; month: string; limit: number }[] = [];
  for (const b of backup.budgets) {
    const categoryId = categoryMap.get(b.categoryId);
    const key = `${categoryId}|${b.month}`;
    if (!categoryId || haveBudget.has(key)) continue;
    haveBudget.add(key);
    newBudgets.push({ userId, categoryId, month: b.month, limit: b.limit });
  }

  // Sumber dana, kategori, dan target harus ada dulu sebelum baris yang merujuknya.
  if (!dryRun) {
    if (newAccounts.length) await db.account.createMany({ data: newAccounts });
    if (newCategories.length) await db.category.createMany({ data: newCategories, skipDuplicates: true });
    await db.$transaction([
      ...chunk(newTransactions).map((data) => db.transaction.createMany({ data, skipDuplicates: true })),
      ...chunk(newGoals).map((data) => db.goal.createMany({ data, skipDuplicates: true })),
      ...chunk(newSavings).map((data) => db.saving.createMany({ data, skipDuplicates: true })),
      ...chunk(newBills).map((data) => db.bill.createMany({ data, skipDuplicates: true })),
      ...chunk(newBudgets).map((data) => db.budget.createMany({ data, skipDuplicates: true })),
    ]);
  }

  return {
    accounts: newAccounts.length,
    categories: newCategories.length,
    transactions: newTransactions.length,
    budgets: newBudgets.length,
    goals: newGoals.length,
    savings: newSavings.length,
    bills: newBills.length,
  };
}
