import { currentMonth, monthRange } from "@/lib/dates";
import { getDb, inTurn } from "@/lib/db";
import type { T } from "@/lib/i18n/translate";
import { billInput, MAX_BILLS } from "./bill-input";
import { isUuid, type EntryResult } from "./entry";
import { alreadyPaid, paidMessage, paymentSteps } from "./pay-bill";
import { resolveFund } from "./queries";

// Tagihan rutin dan cicilan. Tidak ada uang yang dikirim: "bayar" hanya mencatat pengeluarannya.

export async function createBill(userId: string, input: unknown, t: T): Promise<EntryResult> {
  const parsed = billInput.safeParse(input);
  if (!parsed.success) {
    return { error: t("Periksa lagi isiannya. Tenor 2-120 bulan, dan cicilan yang sudah dibayar harus kurang dari tenor.") };
  }

  const db = getDb();
  try {
    const count = await db.bill.count({ where: { userId } });
    if (count >= MAX_BILLS) return { error: t("Maksimal 30 tagihan rutin.") };
    const { totalMonths, paidCount, ...rest } = parsed.data;
    await db.bill.create({
      data: { userId, ...rest, ...(totalMonths ? { totalMonths, paidCount } : {}) },
    });
    return {
      ok: totalMonths
        ? t("Cicilan {name} ditambahkan, {months} bulan lagi.", { name: rest.name, months: totalMonths - paidCount })
        : t("Tagihan ditambahkan."),
    };
  } catch (e) {
    console.error("createBill error", e);
    return { error: t("Gagal menyimpan. Coba lagi.") };
  }
}

/** Ubah tagihan. Pembayaran bulan ini ikut berganti nama, karena dari nama itulah pelunasannya bisa dibatalkan. */
export async function updateBill(userId: string, id: unknown, input: unknown, t: T): Promise<EntryResult> {
  const parsed = billInput.safeParse(input);
  if (!parsed.success) return { error: t("Periksa lagi isiannya. Tenor 2-120 bulan, dan cicilan yang sudah dibayar harus kurang dari tenor.") };
  const missing = { error: t("Tagihan tidak ditemukan. Muat ulang halaman ini.") };
  if (!isUuid(id)) return missing;
  const { name, amount, dueDay, totalMonths, paidCount } = parsed.data;
  try {
    return await inTurn(getDb(), userId, async (tx): Promise<EntryResult> => {
      const bill = await tx.bill.findFirst({ where: { id, userId } });
      if (!bill) return missing;
      // Tagihan rutin tetap rutin dan cicilan tetap cicilan; yang berubah hanya isinya.
      const plan = bill.totalMonths && totalMonths ? { totalMonths, paidCount } : {};
      await tx.bill.update({ where: { id: bill.id, userId }, data: { name, amount, dueDay, ...plan } });
      if (bill.paidMonth && name !== bill.name) {
        const { start, end } = monthRange(bill.paidMonth);
        const paid = await tx.transaction.findMany({ where: { userId, source: "bill", note: bill.name, occurredAt: { gte: start, lt: end } }, select: { id: true, amount: true } });
        const row = paid.find((p) => p.amount === bill.amount) ?? paid[0];
        if (row) await tx.transaction.updateMany({ where: { id: row.id, userId }, data: { note: name } });
      }
      return { ok: t("{name} diperbarui.", { name }) };
    });
  } catch (e) {
    console.error("updateBill error", e);
    return { error: t("Gagal menyimpan. Coba lagi.") };
  }
}

/** null bila id-nya bukan id yang sah. */
export async function removeBill(userId: string, id: unknown, t: T): Promise<EntryResult | null> {
  if (!isUuid(id)) return null;
  try {
    await getDb().bill.deleteMany({ where: { id, userId } });
    return { ok: t("Tagihan dihapus. Pembayaran yang sudah dicatat tetap ada.") };
  } catch (e) {
    console.error("removeBill error", e);
    return { error: t("Gagal menghapus. Coba lagi.") };
  }
}

/** Menandai tagihan bulan ini lunas dan mencatatnya sebagai pengeluaran kategori Tagihan. null bila tagihannya tidak ada. */
export async function settleBill(userId: string, id: unknown, sourceId: unknown, method: unknown, t: T): Promise<EntryResult | null> {
  if (!isUuid(id)) return null;

  const month = currentMonth();
  const db = getDb();
  try {
    const [bill, fund, category] = await Promise.all([
      db.bill.findFirst({ where: { id, userId } }),
      resolveFund(db, userId, String(sourceId ?? "").slice(0, 40), String(method ?? "")),
      db.category.findFirst({ where: { userId, name: "Tagihan", kind: "EXPENSE" } }),
    ]);
    if (!bill) return null;
    if (!fund) return { error: t("Sumber dana tidak ditemukan. Tutup halaman ini, lalu buka lagi.") };
    if (bill.totalMonths && bill.paidCount >= bill.totalMonths) return { ok: t("Cicilan {name} sudah selesai.", { name: bill.name }) };
    if (bill.paidMonth === month) return { ok: t("Tagihan ini sudah lunas bulan ini.") };

    // Dua langkah sekaligus: kalau salah satu gagal, tidak ada yang tersimpan.
    await db.$transaction(paymentSteps(db, { userId, ...fund, categoryId: category?.id ?? null, bill, amount: bill.amount, at: new Date(), month }));
    return { ok: paidMessage(bill, t) };
  } catch (e) {
    // Tombol Bayar ditekan dua kali, atau dari dua tab: yang pertama sudah mencatatnya.
    if (alreadyPaid(e)) return { ok: t("Tagihan ini sudah lunas bulan ini.") };
    console.error("settleBill error", e);
    return { error: t("Gagal menyimpan. Coba lagi.") };
  }
}
