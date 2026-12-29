import { AiBusyError } from "@/lib/ai/gemini";
import { parseReceipt } from "@/lib/ai/receipt";
import { AI_DAILY_LIMIT, takeAiQuota } from "@/lib/ai/usage";
import { currentDate, formatRupiah, slashDate, wibNoon } from "@/lib/dates";
import { getDb } from "@/lib/db";
import type { T } from "@/lib/i18n/translate";
import { findRecorded } from "./duplicates";
import { cashAccount, listSources } from "./queries";

const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

/** `id` = transaksi yang baru dicatat, supaya bisa langsung diperbaiki. */
export type ScanResult = { ok: boolean; message: string; id?: string };

/** Scan foto struk -> satu transaksi pengeluaran. Gambar tidak disimpan. */
export async function recordReceipt(userId: string, file: unknown, t: T): Promise<ScanResult> {
  if (!(file instanceof File)) return { ok: false, message: t("Pilih foto struk dulu.") };
  if (!ALLOWED.has(file.type)) return { ok: false, message: t("Format harus JPG, PNG, atau WebP.") };
  if (file.size === 0 || file.size > MAX_BYTES) {
    return { ok: false, message: t("Ukuran foto maksimal 4 MB.") };
  }

  const db = getDb();
  try {
    const [cash, sources, categories] = await Promise.all([
      cashAccount(db, userId),
      listSources(db, userId),
      db.category.findMany({ where: { userId } }),
    ]);
    if (!cash) return { ok: false, message: t("Sumber dana tidak ditemukan. Tutup halaman ini, lalu buka lagi.") };

    const quota = await takeAiQuota(db, userId, "quickadd", "[foto struk]");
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

    // Struk yang difoto dua kali, atau yang sudah dicatat lewat kalimat: tetap disimpan, tetapi pengguna diberi tahu.
    const [twin] = await findRecorded(db, userId, [{ type: "EXPENSE", amount: receipt.total, date: receipt.date }]);
    const { id } = await db.transaction.create({
      data: {
        userId,
        accountId: receipt.source?.id ?? cash.id,
        method: receipt.method,
        categoryId: receipt.categoryId,
        type: "EXPENSE",
        amount: receipt.total,
        note: receipt.merchant,
        occurredAt: wibNoon(receipt.date),
        source: "ai-receipt",
      },
      select: { id: true },
    });
    const category = categories.find((c) => c.id === receipt.categoryId)?.name ?? "Tanpa kategori";
    const message = t("Dicatat: {merchant}, {total} ({date}).", {
      merchant: receipt.merchant || t(category),
      total: formatRupiah(receipt.total),
      date: slashDate(receipt.date),
    });
    const same = twin && t("{name} dengan nominal yang sama sudah ada di sekitar tanggal itu. Hapus salah satunya kalau dobel.", { name: twin.note || t(twin.category?.name ?? "Tanpa kategori") });
    return { ok: true, id, message: `${message} ${same || t("Cek lagi nominalnya.")}` };
  } catch (e) {
    console.error("recordReceipt error", e);
    return { ok: false, message: e instanceof AiBusyError ? t("Server AI sedang penuh. Coba lagi sebentar.") : t("Gagal memproses struk. Coba lagi.") };
  }
}
