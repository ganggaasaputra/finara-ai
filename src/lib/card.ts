// Pemeriksaan kartu di browser. Nomor lengkap tidak boleh dikirim ke server.

export const BRANDS = ["visa", "mastercard", "other"] as const;
export type Brand = (typeof BRANDS)[number];

export const BRAND_LABEL: Record<Brand, string> = { visa: "Visa", mastercard: "Mastercard", other: "Kartu" };

export const digitsOnly = (value: string) => value.replace(/\D/g, "");

export function cardBrand(number: string): Brand {
  const n = digitsOnly(number);
  if (n.startsWith("4")) return "visa";
  if (/^(5[1-5]|2(22[1-9]|2[3-9]|[3-6]|7[01]|720))/.test(n)) return "mastercard";
  return "other";
}

/** Algoritma Luhn: menangkap salah ketik pada nomor kartu. */
export function validNumber(number: string) {
  const n = digitsOnly(number);
  if (n.length < 13 || n.length > 19 || /^0+$/.test(n)) return false;
  let sum = 0;
  for (let i = 0; i < n.length; i++) {
    let d = Number(n[n.length - 1 - i]);
    if (i % 2 === 1) d = d * 2 > 9 ? d * 2 - 9 : d * 2;
    sum += d;
  }
  return sum % 10 === 0;
}

/** "MM/YY" yang belum lewat. Kartu berlaku sampai akhir bulannya. */
export function validExpiry(value: string, now = new Date()) {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(value);
  if (!match) return false;
  return new Date(2000 + Number(match[2]), Number(match[1]), 1) > now;
}

export const formatNumber = (value: string) => digitsOnly(value).slice(0, 19).replace(/(.{4})(?=.)/g, "$1 ");

export function formatExpiry(value: string) {
  const n = digitsOnly(value).slice(0, 4);
  return n.length > 2 ? `${n.slice(0, 2)}/${n.slice(2)}` : n;
}
