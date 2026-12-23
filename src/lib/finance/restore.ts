import { z } from "zod";
import type { Db } from "@/lib/db";
import { CATEGORY_COLORS, CATEGORY_EMOJIS } from "./category-style";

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
  accounts: z.array(z.object({ id: uuid, name: text(60), createdAt: date.optional() })).max(200),
  categories: z
    .array(z.object({ id: uuid, name: text(60), kind: z.enum(["EXPENSE", "INCOME"]), emoji: z.string().max(8).nullish(), color: z.string().max(9).nullish() }))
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
        source: z.string().max(20),
      }),
    )
    .max(100_000),
  budgets: z.array(z.object({ categoryId: uuid, month, limit: z.number().int().min(1).max(1_000_000_000) })).max(20_000),
  savings: z.array(z.object({ id: uuid, amount: z.number().int().min(-1_000_000_000).max(1_000_000_000), note: z.string().max(500), createdAt: date })).max(50_000),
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

export type Backup = z.infer<typeof backupSchema>;

export type RestoreCounts = {
  accounts: number;
  categories: number;
  transactions: number;
  budgets: number;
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

export const totalCount = (c: RestoreCounts) => c.accounts + c.categories + c.transactions + c.budgets + c.savings + c.bills;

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

/** Asal transaksi yang dikenal aplikasi: form manual, AI, menu Catat bayar ("payment"), dan tombol Bayar tagihan ("bill"). */
const SOURCES = ["manual", "ai-text", "ai-receipt", "payment", "bill"];

/**
 * Hitung (dryRun) atau jalankan pemulihan. Akun dan kategori dicocokkan dengan yang sudah ada lewat id lalu nama;
 * transaksi, tabungan, dan tagihan lewat id; budget lewat pasangan kategori dan bulan.
 */
export async function restoreBackup(db: Db, userId: string, backup: Backup, dryRun: boolean): Promise<RestoreCounts> {
  const [accounts, categories, budgets] = await Promise.all([
    db.account.findMany({ where: { userId }, select: { id: true, name: true } }),
    db.category.findMany({ where: { userId }, select: { id: true, name: true } }),
    db.budget.findMany({ where: { userId }, select: { categoryId: true, month: true } }),
  ]);

  // Akun: id di backup -> id di database ini.
  const accountMap = new Map<string, string>();
  const newAccounts: { id: string; userId: string; name: string; createdAt?: Date }[] = [];
  for (const a of backup.accounts) {
    const hit = accounts.find((x) => x.id === a.id) ?? accounts.find((x) => x.name === a.name) ?? newAccounts.find((x) => x.name === a.name);
    if (hit) accountMap.set(a.id, hit.id);
    else {
      const id = crypto.randomUUID();
      newAccounts.push({ id, userId, name: a.name, createdAt: a.createdAt });
      accountMap.set(a.id, id);
    }
  }
  let fallbackAccount = accounts[0]?.id ?? newAccounts[0]?.id;
  if (!fallbackAccount) {
    fallbackAccount = crypto.randomUUID();
    newAccounts.push({ id: fallbackAccount, userId, name: "Dompet" });
  }

  // Kategori. Emoji dan warna hanya dipakai bila keduanya dari daftar pilihan aplikasi.
  const categoryMap = new Map<string, string>();
  const newCategories: { id: string; userId: string; name: string; kind: "EXPENSE" | "INCOME"; emoji: string | null; color: string | null }[] = [];
  for (const c of backup.categories) {
    const hit = categories.find((x) => x.id === c.id) ?? categories.find((x) => x.name === c.name) ?? newCategories.find((x) => x.name === c.name);
    if (hit) categoryMap.set(c.id, hit.id);
    else {
      const styled = (CATEGORY_EMOJIS as readonly string[]).includes(c.emoji ?? "") && (CATEGORY_COLORS as readonly string[]).includes(c.color ?? "");
      const id = crypto.randomUUID();
      newCategories.push({ id, userId, name: c.name, kind: c.kind, emoji: styled ? (c.emoji ?? null) : null, color: styled ? (c.color ?? null) : null });
      categoryMap.set(c.id, id);
    }
  }

  // Transaksi, tabungan, tagihan: dilewati bila id-nya sudah ada.
  const uniqueById = <T extends { id: string }>(rows: T[]) => [...new Map(rows.map((r) => [r.id, r])).values()];
  const txRows = uniqueById(backup.transactions);
  const savingRows = uniqueById(backup.savings);
  const billRows = uniqueById(backup.bills);
  const [txTaken, savingTaken, billTaken] = await Promise.all([
    takenIds(txRows.map((r) => r.id), (ids) => db.transaction.findMany({ where: { id: { in: ids } }, select: { id: true } })),
    takenIds(savingRows.map((r) => r.id), (ids) => db.saving.findMany({ where: { id: { in: ids } }, select: { id: true } })),
    takenIds(billRows.map((r) => r.id), (ids) => db.bill.findMany({ where: { id: { in: ids } }, select: { id: true } })),
  ]);

  const newTransactions = txRows
    .filter((r) => !txTaken.has(r.id))
    .map((r) => ({
      id: r.id,
      userId,
      accountId: accountMap.get(r.accountId) ?? fallbackAccount,
      categoryId: r.categoryId ? (categoryMap.get(r.categoryId) ?? null) : null,
      type: r.type,
      amount: r.amount,
      note: r.note,
      occurredAt: r.occurredAt,
      source: SOURCES.includes(r.source) ? r.source : "manual",
    }));
  const newSavings = savingRows.filter((r) => !savingTaken.has(r.id)).map((r) => ({ id: r.id, userId, amount: r.amount, note: r.note, createdAt: r.createdAt }));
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

  // Akun dan kategori harus ada dulu sebelum baris yang merujuknya.
  if (!dryRun) {
    if (newAccounts.length) await db.account.createMany({ data: newAccounts });
    if (newCategories.length) await db.category.createMany({ data: newCategories, skipDuplicates: true });
    await db.$transaction([
      ...chunk(newTransactions).map((data) => db.transaction.createMany({ data, skipDuplicates: true })),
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
    savings: newSavings.length,
    bills: newBills.length,
  };
}
