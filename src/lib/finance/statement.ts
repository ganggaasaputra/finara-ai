import { z } from "zod";
import { AiBusyError } from "@/lib/ai/gemini";
import { parseStatement } from "@/lib/ai/statement";
import { AI_DAILY_LIMIT, takeAiQuota } from "@/lib/ai/usage";
import { currentDate, isDate, wibNoon } from "@/lib/dates";
import { getDb, inTurn } from "@/lib/db";
import type { T } from "@/lib/i18n/translate";
import { findRecorded } from "./duplicates";
import { amountInput, type EntryResult } from "./entry";
import { paidMessage, paymentSteps, planPayment, splitPayments } from "./pay-bill";
import { cashAccount, listSources } from "./queries";
import { asMethod, methodsOf, usualMethod, type Method } from "./sources";
import { isLockedPdf, MAX_STATEMENT_FILES, MAX_STATEMENT_MB, MAX_STATEMENT_ROWS, STATEMENT_TYPES, statementTooBig } from "./statement-file";

// Impor mutasi rekening: dibaca AI, diperiksa pengguna, baru disimpan. Berkasnya sendiri tidak pernah disimpan.

/** Satu baris mutasi yang siap diperiksa. */
export type StatementRow = {
  date: string;
  type: "EXPENSE" | "INCOME";
  amount: number;
  note: string;
  categoryId: string | null;
  method: Method | null;
  /** Tagihan yang ikut ditandai lunas saat baris ini disimpan. */
  bill: { id: string; name: string } | null;
  /** Kenapa baris ini dilewati: sudah tercatat, atau hanya pindah antar sumber dana sendiri. Pengguna boleh tetap memilihnya. */
  skip: "recorded" | "own" | null;
};

export type StatementData = { id: string; sourceId: string; rows: StatementRow[]; more: boolean };
export type StatementResult = { error: string } | ({ error?: undefined } & StatementData);

// Isi baris jatah AI-nya sekaligus menjadi tanda apakah hasil bacaannya sudah disimpan.
const WAITING = "[mutasi]";
const SAVED = "[mutasi tersimpan]";

export async function readStatement(userId: string, input: unknown[], t: T): Promise<StatementResult> {
  const files = input.filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return { error: t("Pilih berkas mutasinya dulu.") };
  if (!files.every((f) => STATEMENT_TYPES.includes(f.type))) return { error: t("Berkasnya harus PDF, JPG, PNG, atau WebP.") };
  if (files.length > MAX_STATEMENT_FILES || statementTooBig(files)) {
    return { error: t("Terlalu besar untuk sekali baca (maksimal {max} MB). Baca sebagian dulu, lalu ulangi untuk sisanya.", { max: MAX_STATEMENT_MB.toLocaleString("id-ID") }) };
  }

  const db = getDb();
  const today = currentDate();
  const month = today.slice(0, 7);
  let quota: Awaited<ReturnType<typeof takeAiQuota>> = null;
  try {
    const [sources, categories, bills] = await Promise.all([
      listSources(db, userId),
      db.category.findMany({ where: { userId }, orderBy: { name: "asc" } }),
      db.bill.findMany({ where: { userId }, orderBy: { createdAt: "asc" } }),
    ]);
    quota = await takeAiQuota(db, userId, "statement", WAITING);
    if (!quota) return { error: t("Batas {limit} mutasi per hari tercapai. Coba lagi besok.", { limit: AI_DAILY_LIMIT.statement }) };

    const media = await Promise.all(files.map(async (f) => ({ mimeType: f.type, base64: Buffer.from(await f.arrayBuffer()).toString("base64") })));
    const read = await parseStatement(media, { categories, sources, bills, today });
    if (!read || read.rows.length === 0) return { error: await unreadable(files, t) };

    const recorded = await findRecorded(db, userId, read.rows);
    const settled = new Set<string>();
    const rows = read.rows.map(({ bill, own, method, ...row }, i): StatementRow => {
      // Hanya pembayaran bulan ini yang menandai lunas. Yang lebih lama cukup dicatat, supaya hitungan cicilannya tidak dobel.
      const due = bill && row.date.startsWith(month) ? bill : null;
      const skip = recorded[i] || due?.paidMonth === month ? "recorded" : own ? "own" : null;
      const settles = !skip && due && !settled.has(due.id) && planPayment(due, row.amount, row.date, today).kind === "pay";
      if (settles) settled.add(due.id);
      return { ...row, method, bill: settles ? { id: due.id, name: due.name } : null, skip };
    });
    return { id: quota.id, sourceId: read.source?.id ?? "", rows, more: read.more };
  } catch (e) {
    await quota?.refund();
    if (e instanceof AiBusyError) return { error: t("Server AI sedang penuh. Coba lagi sebentar.") };
    console.error("readStatement error", e);
    return { error: await unreadable(files, t) };
  }
}

async function unreadable(files: File[], t: T) {
  const locked = await Promise.all(files.map(isLockedPdf));
  return locked.includes(true)
    ? t("PDF ini dikunci kata sandi, jadi tidak bisa dibaca. Buka berkasnya, simpan ulang lewat Cetak ke PDF, atau unggah tangkapan layarnya.")
    : t("Mutasinya tidak terbaca. Pastikan tanggal dan nominalnya terlihat jelas, atau unggah per bulan.");
}

const saveInput = z.object({
  id: z.string().uuid(),
  sourceId: z.string().max(40),
  rows: z
    .array(
      z.object({
        date: z.string().refine(isDate),
        type: z.enum(["EXPENSE", "INCOME"]),
        amount: amountInput,
        note: z.string().trim().max(200),
        categoryId: z.string().uuid().nullable(),
        method: z.string().max(10).nullable(),
        billId: z.string().uuid().nullable(),
      }),
    )
    .min(1)
    .max(MAX_STATEMENT_ROWS),
});
export type StatementInput = z.input<typeof saveInput>;

/** Simpan baris yang dipilih pengguna. Semuanya tersimpan bersama atau tidak sama sekali, dan hanya sekali per bacaan. */
export async function saveStatement(userId: string, input: unknown, t: T): Promise<EntryResult> {
  const parsed = saveInput.safeParse(input);
  if (!parsed.success) return { error: t("Periksa lagi isiannya.") };
  const { id, sourceId, rows } = parsed.data;
  const db = getDb();
  const today = currentDate();
  try {
    const [sources, cash, categories] = await Promise.all([
      listSources(db, userId),
      cashAccount(db, userId),
      db.category.findMany({ where: { userId }, select: { id: true, name: true, kind: true } }),
    ]);
    const source = sources.find((s) => s.id === sourceId);
    const accountId = source?.id ?? (sourceId ? undefined : cash?.id);
    if (!accountId) return { error: t("Sumber dana tidak ditemukan. Tutup halaman ini, lalu buka lagi.") };
    const how = (method: string | null, type: "EXPENSE" | "INCOME") => {
      const known = asMethod(method);
      if (!source) return known === "cash" ? null : known;
      return known && methodsOf(source.kind).includes(known) ? known : source.kind === "card" ? usualMethod(source.kind, type) : null;
    };
    const billCategory = categories.find((c) => c.kind === "EXPENSE" && c.name === "Tagihan")?.id ?? null;

    return await inTurn(db, userId, async (tx): Promise<EntryResult> => {
      // Tombol Simpan yang tertekan dua kali, atau diulang setelah sinyal putus, tidak mencatat dua kali.
      const { count } = await tx.chatMessage.updateMany({ where: { id, userId, role: "statement", content: WAITING }, data: { content: SAVED } });
      if (count === 0) return { error: t("Mutasi ini sudah disimpan. Lihat hasilnya di Riwayat.") };

      const bills = await tx.bill.findMany({ where: { userId } });
      const items = rows.map((r) => ({ ...r, billId: r.type === "EXPENSE" && r.date.startsWith(today.slice(0, 7)) ? r.billId : null }));
      const { payments, rest, problems } = splitPayments(items, bills, today, t);
      for (const { bill, item, month } of payments) {
        for (const step of paymentSteps(tx, { userId, accountId, method: how(item.method, "EXPENSE"), categoryId: billCategory, bill, amount: item.amount, at: wibNoon(item.date), month })) await step;
      }
      if (rest.length > 0) {
        await tx.transaction.createMany({
          data: rest.map((r) => ({
            userId,
            accountId,
            method: how(r.method, r.type),
            // Kategori harus milik user ini dan sesuai jenisnya.
            categoryId: categories.find((c) => c.id === r.categoryId && c.kind === r.type)?.id ?? null,
            type: r.type,
            amount: r.amount,
            note: r.note,
            occurredAt: wibNoon(r.date),
            source: "ai-statement",
          })),
        });
      }
      return { ok: [t("{count} transaksi dari mutasi tercatat.", { count: payments.length + rest.length }), ...payments.map((p) => paidMessage(p.bill, t)), ...problems].join(" ") };
    });
  } catch (e) {
    console.error("saveStatement error", e);
    return { error: t("Gagal menyimpan. Coba lagi.") };
  }
}
