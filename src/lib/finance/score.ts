import { currentMonth, currentDate, dateRange, shiftDate, wibDate } from "@/lib/dates";
import type { Db } from "@/lib/db";
import { billItem } from "./installments";

// Skor Cash Flow (0-100): seberapa sehat arus uang pengguna, terutama dari pemasukan dan pengeluarannya.
// Murni hitungan dari catatan 90 hari terakhir, tanpa AI, jadi angka yang sama selalu memberi skor yang sama.

const WINDOW_DAYS = 90;
/** Di bawah ini datanya terlalu sedikit untuk dinilai. */
const MIN_DAYS = 7;
const MONTH_DAYS = 30;
const BILLS = "Tagihan";

/** flow = pemasukan lawan pengeluaran, trend = arah belanja, bills = beban tagihan, reserve = tabungan cadangan. */
export type ScorePart = {
  id: "flow" | "trend" | "bills" | "reserve";
  points: number;
  max: number;
  /**
   * flow: bagian pemasukan yang terpakai (0,8 = 80%). trend: belanja 30 hari terakhir dibanding biasanya (1,1 = naik 10%).
   * bills: bagian pemasukan untuk tagihan. reserve: tabungan cukup untuk berapa bulan pengeluaran.
   */
  value: number;
};

type ScoreLevel = "strong" | "good" | "fair" | "weak";

export type CashFlowScore =
  | { ready: false; missing: "income" | "expense" | "days"; /** Hari lagi sampai cukup, untuk `days`. */ daysLeft: number }
  | {
      ready: true;
      score: number;
      level: ScoreLevel;
      parts: ScorePart[];
      /** Rata-rata per 30 hari. */
      income: number;
      expense: number;
      /** Panjang catatan yang dinilai, paling lama 90 hari. */
      days: number;
      overdueBills: number;
    };

type ScoreInput = {
  /** Hari sejak catatan pertama di jendela itu, termasuk hari ini. */
  days: number;
  income: number;
  /** Pengeluaran tagihan, dan pengeluaran selain tagihan. */
  billsPaid: number;
  daily: number;
  /** Bagian `daily` yang terjadi 30 hari terakhir. */
  dailyRecent: number;
  /** Tagihan bulan ini yang belum dibayar, dan total semua tagihan per bulan. */
  unpaid: number;
  billsPerMonth: number;
  overdueBills: number;
  savings: number;
};

/** Nilai di antara dua titik: `from` memberi `a` poin, `to` memberi `b` poin, di luarnya tetap. */
const between = (value: number, from: number, to: number, a: number, b: number) => a + (b - a) * Math.min(1, Math.max(0, (value - from) / (to - from)));

export function scoreFrom(f: ScoreInput): CashFlowScore {
  if (f.daily + f.billsPaid === 0) return { ready: false, missing: "expense", daysLeft: 0 };
  if (f.income === 0) return { ready: false, missing: "income", daysLeft: 0 };
  if (f.days < MIN_DAYS) return { ready: false, missing: "days", daysLeft: MIN_DAYS - f.days };

  const months = f.days / MONTH_DAYS;
  const short = months < 1;
  // Catatan yang belum sebulan: belanja harian diperkirakan sampai sebulan, tagihannya dihitung utuh, dan gaji hanya sekali.
  const income = short ? f.income : f.income / months;
  const expense = short ? f.daily / months + f.billsPaid + f.unpaid : (f.daily + f.billsPaid) / months;

  const parts: ScorePart[] = [];
  const used = expense / income;
  parts.push({ id: "flow", max: 50, value: used, points: used <= 1 ? between(used, 0.6, 1, 50, 15) : between(used, 1, 1.2, 15, 0) });

  const earlier = f.daily - f.dailyRecent;
  if (f.days >= MONTH_DAYS * 1.5 && earlier > 0) {
    const change = f.dailyRecent / ((earlier / (f.days - MONTH_DAYS)) * MONTH_DAYS);
    parts.push({ id: "trend", max: 15, value: change, points: between(change, 1, 1.4, 15, 0) });
  }
  if (f.billsPerMonth > 0) {
    const share = f.billsPerMonth / income;
    parts.push({ id: "bills", max: 15, value: share, points: between(share, 0.3, 0.6, 15, 0) * (f.overdueBills > 0 ? 0.5 : 1) });
  }
  const covered = Math.max(0, f.savings) / expense;
  parts.push({ id: "reserve", max: 20, value: covered, points: between(covered, 0, 3, 0, 20) });

  const max = parts.reduce((sum, p) => sum + p.max, 0);
  const score = Math.round((parts.reduce((sum, p) => sum + p.points, 0) / max) * 100);
  return {
    ready: true,
    score,
    level: score >= 80 ? "strong" : score >= 60 ? "good" : score >= 40 ? "fair" : "weak",
    parts: parts.map((p) => ({ ...p, points: Math.round(p.points) })),
    income: Math.round(income),
    expense: Math.round(expense),
    days: f.days,
    overdueBills: f.overdueBills,
  };
}

export async function cashFlowScore(db: Db, userId: string): Promise<CashFlowScore> {
  const today = currentDate();
  const month = currentMonth();
  const from = shiftDate(today, 1 - WINDOW_DAYS);
  const recentFrom = shiftDate(today, 1 - MONTH_DAYS);
  const { start, end } = dateRange(from, today);
  const [rows, bills, saved] = await Promise.all([
    db.transaction.findMany({
      where: { userId, occurredAt: { gte: start, lt: end } },
      select: { type: true, amount: true, occurredAt: true, category: { select: { name: true } } },
    }),
    db.bill.findMany({ where: { userId } }),
    db.saving.aggregate({ where: { userId }, _sum: { amount: true } }),
  ]);

  const f: ScoreInput = { days: 0, income: 0, billsPaid: 0, daily: 0, dailyRecent: 0, unpaid: 0, billsPerMonth: 0, overdueBills: 0, savings: saved._sum.amount ?? 0 };
  let first = today;
  for (const row of rows) {
    const date = wibDate(row.occurredAt);
    if (date < first) first = date;
    if (row.type === "INCOME") f.income += row.amount;
    else if (row.category?.name === BILLS) f.billsPaid += row.amount;
    else {
      f.daily += row.amount;
      if (date >= recentFrom) f.dailyRecent += row.amount;
    }
  }
  f.days = rows.length > 0 ? (Date.parse(today) - Date.parse(first)) / 86_400_000 + 1 : 0;
  for (const row of bills) {
    const b = billItem(row, month, Number(today.slice(8)));
    if (b.plan?.completed) continue;
    f.billsPerMonth += b.amount;
    if (!b.paid && !b.later) f.unpaid += b.amount;
    if (b.overdue) f.overdueBills++;
  }
  return scoreFrom(f);
}

/** Bagian yang paling banyak menahan skor, jadi paling terasa bila dibenahi. */
export const weakestPart = (parts: ScorePart[]) => parts.reduce((worst, p) => (p.max - p.points > worst.max - worst.points ? p : worst));
