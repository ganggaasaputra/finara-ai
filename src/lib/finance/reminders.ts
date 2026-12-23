import type { T } from "@/lib/i18n/translate";
import { installmentInfo, startsNextMonth } from "./installments";

// Tagihan dan cicilan yang mendekati jatuh tempo, untuk kartu pengingat di Beranda.
// Murni fungsi tanpa database. Semua tanggal dihitung dalam WIB.

export type ReminderBill = {
  id: string;
  name: string;
  amount: number;
  dueDay: number;
  paidMonth: string | null;
  totalMonths: number | null;
  paidCount: number;
  createdAt: Date;
};

export type Reminder = {
  id: string;
  name: string;
  amount: number;
  /** Selisih hari dari hari ini ke jatuh tempo. Negatif berarti sudah lewat. */
  diff: number;
  /** True bila yang ditagih adalah bulan ini, jadi masih bisa dibayar sekarang. */
  payable: boolean;
  /** Mis. "Cicilan ke-6 dari 24". Kosong untuk tagihan rutin. */
  note: string | null;
  /** Posisi cicilan, supaya tampilan bisa menerjemahkan teksnya sendiri. Kosong untuk tagihan rutin. */
  plan: { n: number; total: number } | null;
};

const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/**
 * Tagihan yang belum dibayar bulan ini dan jatuh tempo dalam `windowDays` hari ke depan (atau sudah terlambat),
 * ditambah tagihan yang sudah dibayar bulan ini tetapi jatuh tempo bulan depannya sudah dekat.
 * Cicilan yang sudah selesai tidak pernah muncul. Urut dari yang paling mendesak.
 */
export function upcomingBills(bills: ReminderBill[], now = new Date(), windowDays = 7): Reminder[] {
  const wib = new Date(now.getTime() + 7 * 3600 * 1000);
  const y = wib.getUTCFullYear();
  const m = wib.getUTCMonth() + 1;
  const today = wib.getUTCDate();
  const month = `${y}-${String(m).padStart(2, "0")}`;
  const monthDays = daysIn(y, m);
  const nextMonthDays = daysIn(y, m + 1);

  const out: Reminder[] = [];
  for (const b of bills) {
    const plan = installmentInfo(b, month);
    if (plan?.completed) continue;
    const note = plan ? `Cicilan ke-${plan.paidCount + 1} dari ${plan.total}` : null;
    const position = plan ? { n: plan.paidCount + 1, total: plan.total } : null;

    if (b.paidMonth === month || startsNextMonth(b, month)) {
      // Sudah beres bulan ini, atau baru mulai bulan depan: ingatkan hanya bila jatuh tempo bulan depan sudah dekat.
      const diff = monthDays - today + Math.min(b.dueDay, nextMonthDays);
      if (diff <= windowDays) out.push({ id: b.id, name: b.name, amount: b.amount, diff, payable: false, note, plan: position });
    } else {
      const diff = Math.min(b.dueDay, monthDays) - today;
      if (diff <= windowDays) out.push({ id: b.id, name: b.name, amount: b.amount, diff, payable: true, note, plan: position });
    }
  }
  return out.sort((a, b) => a.diff - b.diff || a.name.localeCompare(b.name));
}

/** "Terlambat 2 hari", "Jatuh tempo hari ini", "Jatuh tempo besok", "Jatuh tempo 3 hari lagi". */
export function dueLabel(diff: number, t?: T): string {
  if (diff < 0) return t ? t("Terlambat {days} hari", { days: -diff }) : `Terlambat ${-diff} hari`;
  if (diff === 0) return t ? t("Jatuh tempo hari ini") : "Jatuh tempo hari ini";
  if (diff === 1) return t ? t("Jatuh tempo besok") : "Jatuh tempo besok";
  return t ? t("Jatuh tempo {days} hari lagi", { days: diff }) : `Jatuh tempo ${diff} hari lagi`;
}
