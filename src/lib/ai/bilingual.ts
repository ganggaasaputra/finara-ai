import { z } from "zod";
import { DEFAULT_CATEGORIES } from "@/lib/finance/queries";
import { EN } from "@/lib/i18n/en";
import { makeT } from "@/lib/i18n/translate";

// Tulisan AI yang disimpan, misalnya cek mingguan dan hasil konsultasi, dibuat langsung dalam dua bahasa. Jadi saat
// bahasa aplikasi diganti, tulisan lamanya ikut berganti tanpa memanggil AI lagi.

/** Bentuk JSON yang diminta: isi yang sama di `id` dan `en`. */
export const bothSchema = (shape: Record<string, unknown>) => ({ type: "object", properties: { id: shape, en: shape }, required: ["id", "en"] });

export const both = <S extends z.ZodType>(shape: S) => z.object({ id: shape, en: shape });

/** Kalimat dari AI: dirapikan, tidak boleh kosong, dan dipotong bila terlalu panjang. */
export const line = (max: number) =>
  z
    .string()
    .transform((s) => s.replace(/\s+/g, " ").trim())
    .refine((s) => s.length > 0)
    .transform((s) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s));

const english = makeT(EN);
const CATEGORY_NAMES = [...DEFAULT_CATEGORIES, "Tanpa kategori"].map((name) => `${name} = ${english(name)}`).join(", ");

export const BOTH_RULES = [
  'Tulis semua teks dua kali dengan isi yang sama: `id` dalam bahasa Indonesia sehari-hari dengan "kamu", dan `en` dalam bahasa Inggris yang natural dan santai.',
  "Kalimatnya pendek dan langsung. Hangat, tidak menggurui, tanpa jargon, tanpa markdown, tanpa emoji.",
  "Tulis uang dengan format Rp1.250.000 di kedua bahasa. Fakta tentang user hanya dari data; jangan mengarang.",
  `Di \`en\`, nama kategori bawaan ikut diterjemahkan: ${CATEGORY_NAMES}. Nama buatan user tetap apa adanya.`,
];
