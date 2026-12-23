// Terjemahan murni, tanpa Next/React, jadi bisa dipakai di server, klien, dan skrip.
// Kuncinya adalah teks Indonesia apa adanya. Teks yang belum ada di kamus tampil dalam bahasa Indonesia.
export type Dict = Record<string, string>;
export type Vars = Record<string, string | number>;
export type T = (text: string, vars?: Vars) => string;

/** Ganti {nama} dengan nilainya. Kunci yang tidak ada nilainya dibiarkan. */
function fill(text: string, vars?: Vars): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, key: string) => (key in vars ? String(vars[key]) : match));
}

/**
 * Menandai teks tetap (daftar, label, pesan di tingkat modul) sebagai teks yang harus diterjemahkan.
 * Tidak mengubah apa pun saat dijalankan; terjemahannya dilakukan t(...) di tempat teks ditampilkan.
 * Skrip `npm run i18n` ikut memeriksa teks yang ditandai ini.
 */
export const tr = <S extends string>(text: S): S => text;

/** Membelah teks terjemahan di tempat sisipan elemen (mis. email tebal) yang ditandai {x} dengan nilai SLOT. */
export const SLOT = "\u0001";
export function slot(text: string): [string, string] {
  const i = text.indexOf(SLOT);
  return i < 0 ? [text, ""] : [text.slice(0, i), text.slice(i + 1)];
}

export function makeT(dict: Dict): T {
  return (text, vars) => fill(dict[text] ?? text, vars);
}
