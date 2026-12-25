"use server";

import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { AiBusyError } from "@/lib/ai/gemini";
import { parseReceipt } from "@/lib/ai/receipt";
import { AI_DAILY_LIMIT, takeAiQuota } from "@/lib/ai/usage";
import { currentDate, slashDate, wibNoon } from "@/lib/dates";
import { cashAccount, listSources } from "@/lib/finance/queries";
import { refreshFinance } from "@/lib/finance/refresh";
import { getT } from "@/lib/i18n/server";

const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

export type ScanResult = { ok: boolean; message: string };

/** Scan foto struk -> satu transaksi pengeluaran. Gambar tidak disimpan. */
export async function scanReceipt(formData: FormData): Promise<ScanResult> {
  const t = await getT();
  const user = await requireUser();

  const file = formData.get("receipt");
  if (!(file instanceof File)) return { ok: false, message: t("Pilih foto struk dulu.") };
  if (!ALLOWED.has(file.type)) return { ok: false, message: t("Format harus JPG, PNG, atau WebP.") };
  if (file.size === 0 || file.size > MAX_BYTES) {
    return { ok: false, message: t("Ukuran foto maksimal 4 MB.") };
  }

  const db = getDb();
  try {
    const [cash, sources, categories] = await Promise.all([
      cashAccount(db, user.id),
      listSources(db, user.id),
      db.category.findMany({ where: { userId: user.id } }),
    ]);
    if (!cash) return { ok: false, message: t("Sumber dana tidak ditemukan. Muat ulang halaman.") };

    const quota = await takeAiQuota(db, user.id, "quickadd", "[foto struk]");
    if (!quota) {
      return { ok: false, message: t("Batas {limit} input AI per hari tercapai.", { limit: AI_DAILY_LIMIT.quickadd }) };
    }

    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    let receipt;
    try {
      receipt = await parseReceipt(base64, file.type, categories, currentDate(), sources);
    } catch (e) {
      await quota.refund();
      throw e;
    }
    if (!receipt) {
      return { ok: false, message: t("Struk tidak terbaca. Coba foto yang lebih jelas dan terang.") };
    }

    await db.transaction.create({
      data: {
        userId: user.id,
        accountId: receipt.source?.id ?? cash.id,
        method: receipt.method,
        categoryId: receipt.categoryId,
        type: "EXPENSE",
        amount: receipt.total,
        note: receipt.merchant,
        occurredAt: wibNoon(receipt.date),
        source: "ai-receipt",
      },
    });
    refreshFinance();
    const category = categories.find((c) => c.id === receipt.categoryId)?.name ?? "Tanpa kategori";
    return {
      ok: true,
      message: t("Dicatat: {merchant}, Rp {total} ({date}). Cek dan hapus jika salah.", {
        merchant: receipt.merchant || t(category),
        total: receipt.total.toLocaleString("id-ID"),
        date: slashDate(receipt.date),
      }),
    };
  } catch (e) {
    console.error("scanReceipt error", e);
    return { ok: false, message: e instanceof AiBusyError ? t("Server AI sedang penuh. Coba lagi sebentar.") : t("Gagal memproses struk. Coba lagi.") };
  }
}
