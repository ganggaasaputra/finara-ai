import { z } from "zod";

// Aturan tagihan, dipakai form di Transaksi dan "Catat transaksi pakai AI" supaya batasnya selalu sama.

export const MAX_BILLS = 30;

export const billInput = z
  .object({
    name: z.string().trim().min(1).max(60),
    amount: z.coerce.number().int().positive().max(1_000_000_000),
    dueDay: z.coerce.number().int().min(1).max(31),
    // Cicilan bertenor: kosong berarti tagihan rutin tanpa akhir.
    totalMonths: z.coerce.number().int().min(2).max(120).optional(),
    paidCount: z.coerce.number().int().min(0).max(119).default(0),
  })
  .refine((b) => b.totalMonths === undefined || b.paidCount < b.totalMonths, { path: ["paidCount"] });
