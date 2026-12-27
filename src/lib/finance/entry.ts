import { z } from "zod";

// Dipakai bersama oleh Server Action web dan API aplikasi HP, jadi aturan dan pesannya selalu sama.
// Semua fungsi penyimpan di folder ini menerima userId dari sesi yang sudah diperiksa, bukan dari isian pengguna.

/** Hasil menyimpan: `ok` = kalimat berhasil, `error` = kalimat kesalahan yang bisa langsung ditampilkan. */
export type EntryResult = { ok?: string; error?: string };

export const MAX_AMOUNT = 1_000_000_000;

export const amountInput = z.coerce.number().int().positive().max(MAX_AMOUNT);

export const isUuid = (value: unknown): value is string => z.string().uuid().safeParse(value).success;
