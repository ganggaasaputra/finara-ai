import { inTurn, type Db } from "@/lib/db";
import { tr } from "@/lib/i18n/translate";
import { currentMonth, dateRange, monthRange, shiftDate, shiftMonth, wibDate } from "@/lib/dates";
import { installmentInfo, startsNextMonth } from "./installments";
import { NEARLY_USED } from "./pace";
import { shownSavings } from "./savings";
import { asMethod, fundLabel, methodsOf, type Method, type Source, type SourceKind } from "./sources";

// SEMUA fungsi di sini menerima userId dan menyaring dengannya.
// Angka selalu dihitung di sini (SQL), bukan oleh LLM.

// Nama bawaan disimpan dalam bahasa Indonesia di database; tr() menandainya agar terjemahannya tersedia saat ditampilkan.
const DEFAULT_EXPENSE = [tr("Makan"), tr("Transport"), tr("Belanja"), tr("Tagihan"), tr("Hiburan"), tr("Kesehatan"), tr("Pendidikan"), tr("Lainnya")];
const DEFAULT_INCOME = [tr("Gaji"), tr("Freelance"), tr("Lainnya (masuk)")];

export const DEFAULT_CATEGORIES: string[] = [...DEFAULT_EXPENSE, ...DEFAULT_INCOME];

/** Kategori bawaan tidak bisa diubah atau dihapus; selain itu adalah kategori kustom buatan pengguna. */
export const isDefaultCategory = (name: string) => DEFAULT_CATEGORIES.includes(name);

/** Dompet dan kategori bawaan untuk pengguna baru. Hampir selalu sudah ada, jadi biasanya hanya satu pemeriksaan ringan. */
export async function ensureDefaults(db: Db, userId: string) {
  if (await db.account.findFirst({ where: { userId }, select: { id: true } })) return;
  // Beberapa halaman bisa dibuka bersamaan di kunjungan pertama: hanya yang pertama yang membuatnya.
  await inTurn(db, userId, async (tx) => {
    if (await tx.account.findFirst({ where: { userId }, select: { id: true } })) return;
    await tx.account.create({ data: { userId, name: "Dompet" } });
    await tx.category.createMany({
      data: [
        ...DEFAULT_EXPENSE.map((name) => ({ userId, name, kind: "EXPENSE" as const })),
        ...DEFAULT_INCOME.map((name) => ({ userId, name, kind: "INCOME" as const })),
      ],
      skipDuplicates: true,
    });
  });
}

/** Dompet tunai pengguna. Dipakai juga bila sumber dananya tidak disebut. */
export const cashAccount = (db: Db, userId: string) =>
  db.account.findFirst({ where: { userId, kind: "cash" }, orderBy: { createdAt: "asc" }, select: { id: true } });

/** Bank, dompet digital, dan kartu milik pengguna yang belum dihapus. */
export async function listSources(db: Db, userId: string): Promise<Source[]> {
  const rows = await db.account.findMany({
    where: { userId, kind: { not: "cash" }, archivedAt: null },
    orderBy: { createdAt: "asc" },
    select: { id: true, kind: true, name: true, brand: true, last4: true },
  });
  return rows.map((r) => ({ ...r, kind: r.kind as SourceKind }));
}

/**
 * Catatan yang terakhir dipakai saat mencatat manual, paling banyak 5 per jenis dan tanpa nama ganda,
 * supaya pembayaran ke orang atau tempat yang sama tidak perlu diketik ulang.
 */
export async function recentNotes(db: Db, userId: string) {
  const rows = await db.transaction.findMany({
    // "payment" adalah catatan dari menu Catat bayar yang dulu ada.
    where: { userId, source: { in: ["manual", "payment"] }, note: { not: "" } },
    orderBy: { occurredAt: "desc" },
    take: 60,
    select: { note: true, type: true, categoryId: true, method: true, source: true },
  });
  const seen = new Set<string>();
  const count = { EXPENSE: 0, INCOME: 0 };
  return rows.flatMap((row) => {
    // Catat bayar versi lama menulis cara bayarnya di belakang nama: "Ibu Kos · Tunai".
    const note = (row.source === "payment" && !row.method ? row.note.split(" · ")[0] : row.note).trim();
    const key = `${row.type}:${note.toLowerCase()}`;
    if (!note || seen.has(key) || count[row.type] >= 5) return [];
    seen.add(key);
    count[row.type]++;
    return [{ note, kind: row.type, categoryId: row.categoryId }];
  });
}

/**
 * Ubah pilihan dari form menjadi isian transaksi. Sumbernya harus milik pengguna ini; kalau bukan, hasilnya null.
 * Cara bayar yang tidak cocok dengan jenis sumbernya dianggap tidak diketahui.
 * Sumber yang sudah dihapus tidak bisa dipilih lagi, kecuali `current`: sumber yang memang sudah tercatat di transaksinya.
 */
export async function resolveFund(db: Db, userId: string, sourceId: string, method: string, current?: string): Promise<{ accountId: string; method: Method | null } | null> {
  const account = sourceId
    ? await db.account.findFirst({ where: { id: sourceId, userId, ...(sourceId === current ? {} : { archivedAt: null }) }, select: { id: true, kind: true } })
    : await cashAccount(db, userId).then((a) => a && { ...a, kind: "cash" });
  if (!account) return null;
  const known = asMethod(method);
  return { accountId: account.id, method: known && methodsOf(account.kind).includes(known) ? known : null };
}

export async function monthTotals(db: Db, userId: string, month: string) {
  const { start, end } = monthRange(month);
  const rows = await db.transaction.groupBy({
    by: ["type"],
    where: { userId, occurredAt: { gte: start, lt: end } },
    _sum: { amount: true },
  });
  const income = rows.find((r) => r.type === "INCOME")?._sum.amount ?? 0;
  const expense = rows.find((r) => r.type === "EXPENSE")?._sum.amount ?? 0;
  return { month, income, expense, net: income - expense };
}

export const spendingByCategory = (db: Db, userId: string, month: string) => expensesByCategory(db, userId, monthRange(month));

async function expensesByCategory(db: Db, userId: string, { start, end }: { start: Date; end: Date }) {
  const [rows, cats] = await Promise.all([
    db.transaction.groupBy({
      by: ["categoryId"],
      where: { userId, type: "EXPENSE", occurredAt: { gte: start, lt: end } },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    db.category.findMany({ where: { userId } }),
  ]);
  const name = new Map(cats.map((c) => [c.id, c.name]));
  return rows
    .map((r) => ({
      category: r.categoryId ? (name.get(r.categoryId) ?? "Tanpa kategori") : "Tanpa kategori",
      total: r._sum.amount ?? 0,
      count: r._count._all,
    }))
    .sort((a, b) => b.total - a.total);
}

export type DayTotal = { date: string; total: number };

/** Pengeluaran per hari (WIB) dari tanggal `from` sampai `to`. Hari tanpa pengeluaran tetap ada, dengan total 0. */
export async function dailySpending(db: Db, userId: string, from: string, to: string): Promise<DayTotal[]> {
  const { start, end } = dateRange(from, to);
  const rows = await db.transaction.findMany({
    where: { userId, type: "EXPENSE", occurredAt: { gte: start, lt: end } },
    select: { occurredAt: true, amount: true },
  });
  const totals = new Map<string, number>();
  for (let date = from; date <= to; date = shiftDate(date, 1)) totals.set(date, 0);
  for (const r of rows) {
    const date = wibDate(r.occurredAt);
    totals.set(date, (totals.get(date) ?? 0) + r.amount);
  }
  return [...totals].map(([date, total]) => ({ date, total }));
}

const sumDays = (days: DayTotal[]) => days.reduce((sum, d) => sum + d.total, 0);

/**
 * Pengeluaran pada rentang tanggal bebas, misalnya hari ini, minggu lalu, atau akhir pekan. Untuk rentang sampai 7 hari,
 * hari yang sama di minggu sebelumnya ikut dihitung, supaya minggu yang belum selesai tidak dibandingkan dengan seminggu penuh.
 */
export async function spendingBetween(db: Db, userId: string, from: string, to: string) {
  const before = { from: shiftDate(from, -7), to: shiftDate(to, -7) };
  const [days, byCategory, previous] = await Promise.all([
    dailySpending(db, userId, from, to),
    expensesByCategory(db, userId, dateRange(from, to)),
    before.to < from ? dailySpending(db, userId, before.from, before.to).then(sumDays) : null,
  ]);
  const total = sumDays(days);
  return {
    from,
    to,
    number_of_days: days.length,
    total,
    average_per_day: Math.round(total / days.length),
    by_category: byCategory,
    days_with_spending: days.filter((d) => d.total > 0),
    ...(previous === null
      ? {}
      : { same_days_last_week: { ...before, total: previous, change: total === previous ? "sama" : total > previous ? "naik" : "turun", difference: Math.abs(total - previous) } }),
  };
}

/**
 * Budget yang berlaku pada bulan itu. Budget berlanjut tiap bulan: yang dipakai adalah batas terakhir yang dipasang
 * sampai bulan itu, jadi mengubah atau menghapusnya tidak mengubah bulan-bulan sebelumnya.
 * `spending` diisi bila pemanggil juga menampilkannya, supaya tidak dihitung dua kali.
 */
export async function budgetStatus(db: Db, userId: string, month: string, spending = spendingByCategory(db, userId, month)) {
  const [rows, spent] = await Promise.all([
    db.budget.findMany({
      where: { userId, month: { lte: month } },
      orderBy: { month: "desc" },
      distinct: ["categoryId"],
      select: { limit: true, category: { select: { name: true } } },
    }),
    spending,
  ]);
  const budgets = rows.filter((b) => b.limit > 0).sort((a, b) => a.category.name.localeCompare(b.category.name));
  const spentBy = new Map(spent.map((s) => [s.category, s.total]));
  return budgets.map((b) => {
    const used = spentBy.get(b.category.name) ?? 0;
    return {
      category: b.category.name,
      limit: b.limit,
      spent: used,
      remaining: b.limit - used,
      percentUsed: Math.round((used / b.limit) * 100),
    };
  });
}

export type BudgetAlert = { category: string; limit: number; spent: number; percent: number };

/** Kategori yang budgetnya hampir habis atau terlampaui, terparah dulu. */
export function budgetAlerts(status: Awaited<ReturnType<typeof budgetStatus>>): BudgetAlert[] {
  return status
    .filter((b) => b.percentUsed >= NEARLY_USED)
    .map((b) => ({ category: b.category, limit: b.limit, spent: b.spent, percent: b.percentUsed }))
    .sort((a, b) => b.percent - a.percent);
}

export async function monthlyTrend(db: Db, userId: string, endMonth: string, months = 6) {
  const list = Array.from({ length: months }, (_, i) => shiftMonth(endMonth, i - (months - 1)));
  return Promise.all(list.map((m) => monthTotals(db, userId, m)));
}

export async function compareMonths(db: Db, userId: string, a: string, b: string) {
  const [catsA, catsB, totA, totB] = await Promise.all([
    spendingByCategory(db, userId, a),
    spendingByCategory(db, userId, b),
    monthTotals(db, userId, a),
    monthTotals(db, userId, b),
  ]);
  const names = new Set([...catsA.map((c) => c.category), ...catsB.map((c) => c.category)]);
  const byCategory = [...names].map((category) => {
    const x = catsA.find((c) => c.category === category)?.total ?? 0;
    const y = catsB.find((c) => c.category === category)?.total ?? 0;
    return {
      category,
      [a]: x,
      [b]: y,
      diff: y - x,
      percentChange: x > 0 ? Math.round(((y - x) / x) * 100) : null,
    };
  });
  byCategory.sort((p, q) => Math.abs(q.diff) - Math.abs(p.diff));
  return { totals: { [a]: totA, [b]: totB }, byCategory };
}

/** Tabungan yang disetor user sendiri. BUKAN selisih pemasukan dan pengeluaran. */
export async function savingsSummary(db: Db, userId: string, month: string) {
  const { start, end } = monthRange(month);
  const [total, inMonth, recent] = await Promise.all([
    db.saving.aggregate({ where: { userId }, _sum: { amount: true } }),
    // Dana target yang sudah dipakai bukan penarikan, karena uangnya memang ditabung untuk itu.
    db.saving.aggregate({ where: { userId, used: false, createdAt: { gte: start, lt: end } }, _sum: { amount: true } }),
    db.saving.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 10, include: { goal: { select: { name: true } } } }),
  ]);
  return {
    month,
    balance: total._sum.amount ?? 0,
    net_deposits_in_month: inMonth._sum.amount ?? 0,
    recent: shownSavings(recent)
      .slice(0, 5)
      .map((s) => ({ date: wibDate(s.createdAt), amount: s.amount, note: s.note, goal: s.goal?.name ?? null, moved_between_own_savings: s.moved, spent_on_goal: s.used })),
  };
}

/** Tagihan rutin dan status bayarnya untuk bulan berjalan. */
export async function billsStatus(db: Db, userId: string) {
  const month = currentMonth();
  const bills = await db.bill.findMany({ where: { userId }, orderBy: [{ dueDay: "asc" }, { name: "asc" }] });
  const items = bills.map((b) => {
    const plan = installmentInfo(b, month);
    return {
      name: b.name,
      amount: b.amount,
      due_day: b.dueDay,
      // Cicilan yang sudah selesai tidak ditagih lagi.
      paid: plan?.completed || b.paidMonth === month,
      // Baru dibuat setelah jatuh temponya lewat: belum ada yang harus dibayar bulan ini.
      ...(startsNextMonth(b, month) ? { first_due_month: shiftMonth(month, 1) } : {}),
      ...(plan
        ? {
            installment: {
              paid_count: plan.paidCount,
              total_months: plan.total,
              remaining_months: plan.remainingMonths,
              remaining_total: plan.remainingAmount,
              last_installment_month: plan.finishMonth,
              completed: plan.completed,
            },
          }
        : {}),
    };
  });
  return {
    month,
    bills: items,
    unpaid_total: items.filter((b) => !b.paid && !b.first_due_month).reduce((s, b) => s + b.amount, 0),
    installments_remaining_total: items.reduce((s, b) => s + (b.installment?.remaining_total ?? 0), 0),
  };
}

export async function recentTransactions(
  db: Db,
  userId: string,
  limit = 20,
  categoryName?: string,
) {
  const rows = await db.transaction.findMany({
    where: { userId, ...(categoryName ? { category: { name: categoryName } } : {}) },
    orderBy: { occurredAt: "desc" },
    take: Math.min(Math.max(limit, 1), 100),
    include: { category: true, account: true },
  });
  return rows.map((t) => ({
    id: t.id,
    date: wibDate(t.occurredAt),
    type: t.type,
    amount: t.amount,
    note: t.note,
    category: t.category?.name ?? "Tanpa kategori",
    paid_with: fundLabel(t.account, t.method, (s) => s) ?? "tidak dicatat",
  }));
}
