import { slashDate } from "@/lib/dates";
import type { Tx } from "@/lib/db";
import type { T } from "@/lib/i18n/translate";

// Aturan membayar tagihan, dipakai tombol Bayar dan "Catat transaksi pakai AI" supaya hasilnya selalu sama.

type PayableBill = {
  id: string;
  name: string;
  amount: number;
  paidMonth: string | null;
  totalMonths: number | null;
  paidCount: number;
};

type PaymentPlan =
  /** Tandai lunas untuk `month`, dan catat pengeluarannya. */
  | { kind: "pay"; month: string }
  /** Sudah lunas di bulan itu, atau semua cicilannya sudah selesai: jangan dicatat dua kali. */
  | { kind: "paid" }
  | { kind: "finished" }
  /** Cukup dicatat sebagai pengeluaran biasa: belum tiba tanggalnya, bulan lama, atau cicilannya dibayar sebagian. */
  | { kind: "future" }
  | { kind: "old" }
  | { kind: "partial" };

/** `date` dan `today` dalam YYYY-MM-DD (WIB). */
export function planPayment(bill: PayableBill, amount: number, date: string, today: string): PaymentPlan {
  const month = date.slice(0, 7);
  if (bill.totalMonths && bill.paidCount >= bill.totalMonths) return { kind: "finished" };
  if (bill.paidMonth === month) return { kind: "paid" };
  if (date > today) return { kind: "future" };
  if (bill.paidMonth !== null && month < bill.paidMonth) return { kind: "old" };
  // Tagihan rutin seperti listrik memang berubah nominalnya, tetapi cicilan yang kurang berarti belum lunas.
  if (bill.totalMonths && amount < bill.amount) return { kind: "partial" };
  return { kind: "pay", month };
}

/** Keadaan tagihan setelah dibayar. */
const afterPayment = (bill: PayableBill, month: string): PayableBill => ({
  ...bill,
  paidMonth: month,
  paidCount: bill.totalMonths ? bill.paidCount + 1 : bill.paidCount,
});

/**
 * Dua langkah yang harus dijalankan bersama dalam satu $transaction: tandai lunas, lalu catat pengeluarannya.
 * Penandaan hanya berhasil bila tagihannya masih persis seperti saat dibaca. Bila keburu dibayar (tombol ditekan
 * dua kali), langkah ini gagal dan seluruhnya batal, jadi pengeluarannya tidak tercatat dua kali.
 */
export function paymentSteps(
  db: Tx,
  p: { userId: string; accountId: string; method: string | null; categoryId: string | null; bill: PayableBill; amount: number; at: Date; month: string },
) {
  return [
    db.bill.update({
      where: { id: p.bill.id, userId: p.userId, paidMonth: p.bill.paidMonth, paidCount: p.bill.paidCount },
      data: { paidMonth: p.month, ...(p.bill.totalMonths ? { paidCount: { increment: 1 } } : {}) },
      select: { id: true },
    }),
    db.transaction.create({
      data: {
        userId: p.userId,
        accountId: p.accountId,
        method: p.method,
        categoryId: p.categoryId,
        type: "EXPENSE",
        amount: p.amount,
        // Nama dan source ini dipakai deleteTransaction untuk membatalkan pelunasannya.
        note: p.bill.name,
        occurredAt: p.at,
        source: "bill",
      },
    }),
  ];
}

/** Gagalnya paymentSteps karena tagihannya sudah dibayar lebih dulu (P2025 = baris yang cocok tidak ada). */
export const alreadyPaid = (e: unknown) => e instanceof Error && "code" in e && e.code === "P2025";

/** Pesan setelah pembayaran berhasil. `bill` adalah keadaan sebelum dibayar. */
export function paidMessage(bill: PayableBill, t: T): string {
  const { name, totalMonths, paidCount } = bill;
  if (!totalMonths) return t("{name} lunas dan tercatat sebagai pengeluaran.", { name });
  if (paidCount + 1 >= totalMonths) return t("Cicilan terakhir {name} terbayar. Cicilanmu selesai!", { name });
  return t("{name} cicilan ke-{n} dari {total} tercatat.", { name, n: paidCount + 1, total: totalMonths });
}

type PaidItem = { billId: string | null; amount: number; date: string };

/**
 * Memisahkan pembayaran tagihan dari transaksi biasa. Pembayaran yang tidak bisa menandai lunas
 * tetap dicatat sebagai pengeluaran biasa, kecuali yang jelas ganda. Alasannya selalu dijelaskan di `problems`.
 */
export function splitPayments<I extends PaidItem>(items: I[], bills: PayableBill[], today: string, t: T) {
  const current = new Map(bills.map((b) => [b.id, b]));
  const payments: { bill: PayableBill; item: I; month: string }[] = [];
  const rest: I[] = [];
  const problems: string[] = [];

  // Dari tanggal terlama, supaya "bulan lalu dan bulan ini" dihitung berurutan.
  for (const item of [...items].sort((a, b) => a.date.localeCompare(b.date))) {
    const bill = item.billId ? current.get(item.billId) : undefined;
    if (!bill) {
      rest.push(item);
      continue;
    }
    const { name } = bill;
    const plan = planPayment(bill, item.amount, item.date, today);
    if (plan.kind === "pay") {
      payments.push({ bill, item, month: plan.month });
      current.set(bill.id, afterPayment(bill, plan.month));
    } else if (plan.kind === "paid") {
      const month = slashDate(item.date.slice(0, 7));
      problems.push(t("{name} sudah lunas untuk {month}, jadi tidak dicatat lagi. Kalau ini pembayaran lain, pakai Isi manual.", { name, month }));
    } else if (plan.kind === "finished") {
      problems.push(t("Semua cicilan {name} sudah lunas, jadi tidak dicatat lagi. Kalau ini pembayaran lain, pakai Isi manual.", { name }));
    } else {
      rest.push(item);
      if (plan.kind === "partial") problems.push(t("{name} belum ditandai lunas karena nominalnya kurang dari cicilan per bulan.", { name }));
      else if (plan.kind === "future") problems.push(t("{name} belum ditandai lunas karena tanggal bayarnya belum tiba.", { name }));
      else problems.push(t("{name} tidak ditandai lunas karena bulan sesudahnya sudah dibayar.", { name }));
    }
  }
  return { payments, rest, problems };
}
