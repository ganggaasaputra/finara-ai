import { shiftMonth, wibDate } from "@/lib/dates";

// Hitungan cicilan bertenor. Murni fungsi tanpa database, dipakai halaman Transaksi, Statistik, dan asisten AI.

type InstallmentInput = {
  amount: number;
  totalMonths: number | null;
  paidCount: number;
  paidMonth: string | null;
  dueDay: number;
  createdAt: Date;
};

type InstallmentInfo = {
  total: number;
  paidCount: number;
  remainingMonths: number;
  remainingAmount: number;
  /** Cicilan terakhir jatuh di bulan ini (YYYY-MM). Null bila sudah selesai. */
  finishMonth: string | null;
  completed: boolean;
};

/**
 * Tagihan yang baru dibuat setelah tanggal jatuh temponya lewat (dibuat tanggal 23, jatuh tempo tanggal 12):
 * tagihan pertamanya bulan depan, jadi bulan ini tidak dianggap terlambat.
 */
export function startsNextMonth(bill: Pick<InstallmentInput, "dueDay" | "paidMonth" | "createdAt">, month: string): boolean {
  if (bill.paidMonth) return false;
  const created = wibDate(bill.createdAt);
  const [y, m] = month.split("-").map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return created.slice(0, 7) === month && Number(created.slice(8)) > Math.min(bill.dueDay, lastDay);
}

/** Null untuk tagihan rutin tanpa akhir. */
export function installmentInfo(bill: InstallmentInput, month: string): InstallmentInfo | null {
  if (!bill.totalMonths) return null;
  const paidCount = Math.min(bill.paidCount, bill.totalMonths);
  const remainingMonths = bill.totalMonths - paidCount;
  const paidThisMonth = bill.paidMonth === month || startsNextMonth(bill, month);
  return {
    total: bill.totalMonths,
    paidCount,
    remainingMonths,
    remainingAmount: remainingMonths * bill.amount,
    // Cicilan berikutnya jatuh bulan ini bila belum dibayar, kalau sudah dibayar bergeser ke bulan depan.
    finishMonth: remainingMonths === 0 ? null : shiftMonth(month, paidThisMonth ? remainingMonths : remainingMonths - 1),
    completed: remainingMonths === 0,
  };
}

type BillState = {
  /** Tanggal jatuh tempo di bulan ini (tanggal 31 menjadi 28-30 di bulan pendek). */
  due: number;
  plan: InstallmentInfo | null;
  paid: boolean;
  /** Pembayaran pertamanya baru bulan depan. */
  later: boolean;
  overdue: boolean;
};

/** Satu tagihan siap tampil: isinya ditambah keadaannya bulan ini. */
export type BillItem = { id: string; name: string; amount: number; /** Tanggal yang dipilih pengguna, 1-31. */ dueDay: number } & BillState;

export const billItem = (bill: InstallmentInput & { id: string; name: string }, month: string, today: number): BillItem => ({
  id: bill.id,
  name: bill.name,
  amount: bill.amount,
  dueDay: bill.dueDay,
  ...billState(bill, month, today),
});

/** Keadaan tagihan di bulan berjalan. `today` = tanggal hari ini (1-31, WIB). */
function billState(bill: InstallmentInput, month: string, today: number): BillState {
  const [y, m] = month.split("-").map(Number);
  const due = Math.min(bill.dueDay, new Date(Date.UTC(y, m, 0)).getUTCDate());
  const plan = installmentInfo(bill, month);
  // Cicilan yang sudah selesai tidak ditagih lagi.
  const paid = !!plan?.completed || bill.paidMonth === month;
  const later = !paid && startsNextMonth(bill, month);
  return { due, plan, paid, later, overdue: !paid && !later && today > due };
}
