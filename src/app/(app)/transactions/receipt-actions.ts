"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { AiBusyError } from "@/lib/ai/gemini";
import { parseReceipt } from "@/lib/ai/receipt";
import { getT } from "@/lib/i18n/server";

const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);
const DAILY_LIMIT = 50;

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
    const since = new Date(Date.now() - 24 * 3600 * 1000);
    const used = await db.chatMessage.count({
      where: { userId: user.id, role: "quickadd", createdAt: { gte: since } },
    });
    if (used >= DAILY_LIMIT) {
      return { ok: false, message: t("Batas {limit} input AI per hari tercapai.", { limit: DAILY_LIMIT }) };
    }

    const [account, categories] = await Promise.all([
      db.account.findFirst({ where: { userId: user.id } }),
      db.category.findMany({ where: { userId: user.id } }),
    ]);
    if (!account) return { ok: false, message: t("Dompet belum tersedia, muat ulang halaman.") };

    // Hitung sebagai pemakaian AI sebelum memanggil Gemini.
    await db.chatMessage.create({
      data: { userId: user.id, role: "quickadd", content: "[foto struk]" },
    });

    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const today = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
    const receipt = await parseReceipt(base64, file.type, categories, today);
    if (!receipt) {
      return { ok: false, message: t("Struk tidak terbaca. Coba foto yang lebih jelas dan terang.") };
    }

    await db.transaction.create({
      data: {
        userId: user.id,
        accountId: account.id,
        categoryId: receipt.categoryId,
        type: "EXPENSE",
        amount: receipt.total,
        note: receipt.merchant,
        occurredAt: new Date(`${receipt.date}T12:00:00+07:00`),
        source: "ai-receipt",
      },
    });
    revalidatePath("/transactions");
    revalidatePath("/dashboard");
    revalidatePath("/spending");
    return {
      ok: true,
      message: t("Dicatat: {merchant}, Rp {total} ({date}). Cek dan hapus jika salah.", {
        merchant: receipt.merchant,
        total: receipt.total.toLocaleString("id-ID"),
        date: receipt.date,
      }),
    };
  } catch (e) {
    console.error("scanReceipt error", e);
    return { ok: false, message: e instanceof AiBusyError ? t("Server AI sedang penuh. Coba lagi sebentar.") : t("Gagal memproses struk. Coba lagi.") };
  }
}
