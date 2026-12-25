"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { currentMonth } from "@/lib/dates";
import { getDb, inTurn } from "@/lib/db";
import { billInput, MAX_BILLS } from "@/lib/finance/bill-input";
import { alreadyPaid, paidMessage, paymentSteps } from "@/lib/finance/pay-bill";
import { resolveFund } from "@/lib/finance/queries";
import { refreshFinance } from "@/lib/finance/refresh";
import { setFlash } from "@/lib/flash";
import { getT } from "@/lib/i18n/server";

// Tabungan dan tagihan rutin. Tidak ada uang yang dipindahkan: semuanya hanya catatan.
// Setiap query menyaring userId karena Prisma melewati RLS.

export type EntryResult = { ok?: string; error?: string };

/** Kembali ke daftarnya di Transaksi dan tampilkan hasilnya di sana. Dipakai juga oleh tombol Bayar di Beranda. */
async function backToList(jenis: "tabungan" | "tagihan", result: EntryResult): Promise<never> {
  refreshFinance();
  setFlash(await cookies(), result);
  redirect(`/transactions?jenis=${jenis}#riwayat`);
}

const rupiah = z.coerce.number().int().positive().max(1_000_000_000);

const savingInput = z.object({
  kind: z.enum(["deposit", "withdraw"]),
  amount: rupiah,
  note: z.string().trim().max(100).default(""),
});

export async function changeSaving(formData: FormData): Promise<EntryResult> {
  const t = await getT();
  const user = await requireUser();
  const parsed = savingInput.safeParse({
    kind: formData.get("kind"),
    amount: formData.get("amount"),
    note: formData.get("note") ?? "",
  });
  if (!parsed.success) return { error: t("Isi nominal antara Rp1 dan Rp1.000.000.000.") };
  const { kind, amount, note } = parsed.data;

  const db = getDb();
  let result: EntryResult;
  try {
    // Saldo diperiksa dan dicatat bergiliran, supaya dua penarikan bersamaan tidak membuat saldo minus.
    result = await inTurn(db, user.id, async (tx): Promise<EntryResult> => {
      const balance = (await tx.saving.aggregate({ where: { userId: user.id }, _sum: { amount: true } }))._sum.amount ?? 0;
      if (kind === "withdraw" && amount > balance) return { error: t("Penarikan melebihi saldo tabungan.") };
      await tx.saving.create({ data: { userId: user.id, amount: kind === "deposit" ? amount : -amount, note } });
      return { ok: kind === "deposit" ? t("Setoran tercatat.") : t("Penarikan tercatat.") };
    });
  } catch (e) {
    console.error("changeSaving error", e);
    result = { error: t("Gagal menyimpan. Coba lagi.") };
  }
  refreshFinance();
  return result;
}

export async function deleteSaving(formData: FormData) {
  const t = await getT();
  const user = await requireUser();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const db = getDb();
  let result: EntryResult;
  try {
    result = await inTurn(db, user.id, async (tx): Promise<EntryResult> => {
      const row = await tx.saving.findFirst({ where: { id: id.data, userId: user.id } });
      // Sudah dihapus dari tab lain: hasil akhirnya sama.
      if (!row) return { ok: t("Catatan dihapus.") };
      const balance = (await tx.saving.aggregate({ where: { userId: user.id }, _sum: { amount: true } }))._sum.amount ?? 0;
      // Menghapus setoran tidak boleh membuat saldo minus.
      if (balance - row.amount < 0) return { error: t("Setoran ini sudah terpakai oleh penarikan, jadi tidak bisa dihapus.") };
      await tx.saving.deleteMany({ where: { id: row.id, userId: user.id } });
      return { ok: t("Catatan dihapus.") };
    });
  } catch (e) {
    console.error("deleteSaving error", e);
    result = { error: t("Gagal menghapus. Coba lagi.") };
  }
  await backToList("tabungan", result);
}

export async function addBill(formData: FormData): Promise<EntryResult> {
  const t = await getT();
  const user = await requireUser();
  const parsed = billInput.safeParse({
    name: formData.get("name"),
    amount: formData.get("amount"),
    dueDay: formData.get("dueDay"),
    totalMonths: formData.get("totalMonths") || undefined,
    paidCount: formData.get("paidCount") || 0,
  });
  if (!parsed.success) {
    return { error: t("Periksa lagi isiannya. Tenor 2-120 bulan, dan cicilan yang sudah dibayar harus kurang dari tenor.") };
  }

  const db = getDb();
  let result: EntryResult;
  try {
    const count = await db.bill.count({ where: { userId: user.id } });
    if (count >= MAX_BILLS) {
      result = { error: t("Maksimal 30 tagihan rutin.") };
    } else {
      const { totalMonths, paidCount, ...rest } = parsed.data;
      await db.bill.create({
        data: { userId: user.id, ...rest, ...(totalMonths ? { totalMonths, paidCount } : {}) },
      });
      result = { ok: totalMonths
          ? t("Cicilan {name} ditambahkan, {months} bulan lagi.", { name: rest.name, months: totalMonths - paidCount })
          : t("Tagihan ditambahkan.") };
    }
  } catch (e) {
    console.error("addBill error", e);
    result = { error: t("Gagal menyimpan. Coba lagi.") };
  }
  refreshFinance();
  return result;
}

export async function deleteBill(formData: FormData) {
  const t = await getT();
  const user = await requireUser();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  let result: EntryResult;
  try {
    await getDb().bill.deleteMany({ where: { id: id.data, userId: user.id } });
    result = { ok: t("Tagihan dihapus. Pembayaran yang sudah dicatat tetap ada.") };
  } catch (e) {
    console.error("deleteBill error", e);
    result = { error: t("Gagal menghapus. Coba lagi.") };
  }
  await backToList("tagihan", result);
}

/** Menandai tagihan bulan ini lunas dan mencatatnya sebagai pengeluaran kategori Tagihan. */
export async function payBill(formData: FormData) {
  const t = await getT();
  const user = await requireUser();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return;

  const month = currentMonth();
  const db = getDb();
  let result: EntryResult;
  try {
    const [bill, fund, category] = await Promise.all([
      db.bill.findFirst({ where: { id: id.data, userId: user.id } }),
      resolveFund(db, user.id, String(formData.get("sourceId") ?? "").slice(0, 40), String(formData.get("method") ?? "")),
      db.category.findFirst({ where: { userId: user.id, name: "Tagihan", kind: "EXPENSE" } }),
    ]);
    if (!bill) return;
    if (!fund) {
      result = { error: t("Sumber dana tidak ditemukan. Muat ulang halaman.") };
    } else if (bill.totalMonths && bill.paidCount >= bill.totalMonths) {
      result = { ok: t("Cicilan {name} sudah selesai.", { name: bill.name }) };
    } else if (bill.paidMonth === month) {
      result = { ok: t("Tagihan ini sudah lunas bulan ini.") };
    } else {
      // Dua langkah sekaligus: kalau salah satu gagal, tidak ada yang tersimpan.
      await db.$transaction(
        paymentSteps(db, { userId: user.id, ...fund, categoryId: category?.id ?? null, bill, amount: bill.amount, at: new Date(), month }),
      );
      result = { ok: paidMessage(bill, t) };
    }
  } catch (e) {
    if (alreadyPaid(e)) {
      // Tombol Bayar ditekan dua kali, atau dari dua tab: yang pertama sudah mencatatnya.
      result = { ok: t("Tagihan ini sudah lunas bulan ini.") };
    } else {
      console.error("payBill error", e);
      result = { error: t("Gagal menyimpan. Coba lagi.") };
    }
  }
  await backToList("tagihan", result);
}
