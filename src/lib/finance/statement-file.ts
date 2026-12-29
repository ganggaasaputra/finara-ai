// Batas berkas mutasi, dipakai browser sebelum mengunggah dan server sebelum membaca.

export const STATEMENT_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
/** PDF, foto, dan potongan tangkapan layar panjang dihitung satu per satu. */
export const MAX_STATEMENT_FILES = 12;
/** Kiriman ke server dibatasi 4 MB, termasuk pembungkusnya. */
export const MAX_STATEMENT_MB = 3.5;
/** Baris yang ditampilkan dan disimpan sekali jalan. */
export const MAX_STATEMENT_ROWS = 300;

export const statementTooBig = (files: { size: number }[]) => files.reduce((sum, f) => sum + f.size, 0) > MAX_STATEMENT_MB * 1024 * 1024;

/** E-statement bank sering dikunci kata sandi. Tandanya tertulis terbuka di berkasnya, walau isinya diacak. */
export async function isLockedPdf(file: File) {
  if (file.type !== "application/pdf") return false;
  return /\/Encrypt\s*(\d+\s+\d+\s+R|<<)/.test(new TextDecoder("latin1").decode(await file.arrayBuffer()));
}
