"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { currentMonth } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { billInput, MAX_BILLS } from "@/lib/finance/bill-input";
import { paidMessage, paymentSteps } from "@/lib/finance/pay-bill";
import { getT } from "@/lib/i18n/server";

// Tabungan dan tagihan rutin. Tidak ada uang yang dipindahkan: semuanya hanya catatan.
// Setiap query menyaring userId karena Prisma melewati RLS.

type Tab = "tabungan" | "tagihan";

function done(tab: Tab, result: { ok?: string; error?: string }): never {
  revalidatePath("/spending");
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  const key = result.error ? "error" : "ok";
  redirect(`/spending?tab=${tab}&${key}=${encodeURIComponent(result.error ?? result.ok ?? "")}`);
}

const rupiah = z.coerce.number().int().positive().max(1_000_000_000);

const savingInput = z.object({
  kind: z.enum(["deposit", "withdraw"]),
  amount: rupiah,
  note: z.string().trim().max(100).default(""),
});

export async function changeSaving(formData: FormData) {
  const t = await getT();
  const user = await requireUser();
  const parsed = savingInput.safeParse({
    kind: formData.get("kind"),
    amount: formData.get("amount"),
    note: formData.get("note") ?? "",
  });
  if (!parsed.success) return done("tabungan", { error: t("Isi nominal dengan angka lebih dari 0.") });
  const { kind, amount, note } = parsed.data;

  const db = getDb();
  let result: { ok?: string; error?: string };
  try {
    const balance = (await db.saving.aggregate({ where: { userId: user.id }, _sum: { amount: true } }))._sum.amount ?? 0;
    if (kind === "withdraw" && amount > balance) {
      result = { error: t("Penarikan melebihi saldo tabungan.") };
    } else {
      await db.saving.create({ data: { userId: user.id, amount: kind === "deposit" ? amount : -amount, note } });
      result = { ok: kind === "deposit" ? t("Setoran tercatat.") : t("Penarikan tercatat.") };
    }
  } catch (e) {
    console.error("changeSaving error", e);
    result = { error: t("Gagal menyimpan. Coba lagi.") };
  }
  done("tabungan", result);
}

export async function deleteSaving(formData: FormData) {
  const t = await getT();
  const user = await requireUser();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const db = getDb();
  let result: { ok?: string; error?: string };
  const [row, balance] = await Promise.all([
    db.saving.findFirst({ where: { id: id.data, userId: user.id } }),
    db.saving.aggregate({ where: { userId: user.id }, _sum: { amount: true } }),
  ]);
  if (!row) return;
  // Menghapus setoran tidak boleh membuat saldo minus.
  if ((balance._sum.amount ?? 0) - row.amount < 0) {
    result = { error: t("Setoran ini sudah terpakai oleh penarikan, jadi tidak bisa dihapus.") };
  } else {
    await db.saving.deleteMany({ where: { id: row.id, userId: user.id } });
    result = { ok: t("Catatan dihapus.") };
  }
  done("tabungan", result);
}

export async function addBill(formData: FormData) {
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
    return done("tagihan", { error: t("Periksa lagi isiannya. Tenor 2-120 bulan, dan cicilan yang sudah dibayar harus kurang dari tenor.") });
  }

  const db = getDb();
  let result: { ok?: string; error?: string };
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
  done("tagihan", result);
}

export async function deleteBill(formData: FormData) {
  const t = await getT();
  const user = await requireUser();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const db = getDb();
  await db.bill.deleteMany({ where: { id: id.data, userId: user.id } });
  done("tagihan", { ok: t("Tagihan dihapus. Pembayaran yang sudah dicatat tetap ada.") });
}

/** Menandai tagihan bulan ini lunas dan mencatatnya sebagai pengeluaran kategori Tagihan. */
export async function payBill(formData: FormData) {
  const t = await getT();
  const user = await requireUser();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return;

  const month = currentMonth();
  const db = getDb();
  let result: { ok?: string; error?: string };
  try {
    const [bill, account, category] = await Promise.all([
      db.bill.findFirst({ where: { id: id.data, userId: user.id } }),
      db.account.findFirst({ where: { userId: user.id } }),
      db.category.findFirst({ where: { userId: user.id, name: "Tagihan", kind: "EXPENSE" } }),
    ]);
    if (!bill || !account) return;
    if (bill.totalMonths && bill.paidCount >= bill.totalMonths) {
      result = { ok: t("Cicilan {name} sudah selesai.", { name: bill.name }) };
    } else if (bill.paidMonth === month) {
      result = { ok: t("Tagihan ini sudah lunas bulan ini.") };
    } else {
      // Dua langkah sekaligus: kalau salah satu gagal, tidak ada yang tersimpan.
      await db.$transaction(
        paymentSteps(db, { userId: user.id, accountId: account.id, categoryId: category?.id ?? null, bill, amount: bill.amount, at: new Date(), month }),
      );
      result = { ok: paidMessage(bill, t) };
    }
  } catch (e) {
    console.error("payBill error", e);
    result = { error: t("Gagal menyimpan. Coba lagi.") };
  }
  done("tagihan", result);
}
