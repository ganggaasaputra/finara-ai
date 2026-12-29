import type { Dict } from "./translate";
import { part1 } from "./en/part1";
import { part2 } from "./en/part2";
import { part3 } from "./en/part3";
import { part4 } from "./en/part4";

/**
 * Kamus bahasa Inggris. Kunci = teks Indonesia persis seperti di kode; teks yang belum ada di sini
 * tampil dalam bahasa Indonesia. Jalankan `npm run i18n` untuk memeriksa kelengkapannya.
 */
export const EN: Dict = { ...part1, ...part2, ...part3, ...part4 };
