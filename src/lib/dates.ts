const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function isMonth(value: string): boolean {
  return MONTH_RE.test(value);
}

// Semua tanggal di aplikasi mengikuti WIB (UTC+7), di mana pun servernya berjalan.
const WIB_OFFSET_MS = 7 * 3600 * 1000;

/** Waktu yang digeser ke WIB. Baca hasilnya dengan metode UTC, misalnya getUTCDate(). */
export const toWib = (date: Date) => new Date(date.getTime() + WIB_OFFSET_MS);

/** Tanggal dalam WIB, format YYYY-MM-DD. */
export const wibDate = (date: Date) => toWib(date).toISOString().slice(0, 10);

/** Bulan dalam WIB, format YYYY-MM. */
export const wibMonth = (date: Date) => wibDate(date).slice(0, 7);

/** Tanggal YYYY-MM-DD yang benar-benar ada, tahun 2000 sampai 2099. */
export function isDate(value: string): boolean {
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(value)) return false;
  // Tanggal seperti 2026-02-30 digeser diam-diam oleh Date, jadi dicocokkan lagi dengan aslinya.
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export const currentDate = () => wibDate(new Date());
export const currentMonth = () => wibMonth(new Date());

/** Geser tanggal YYYY-MM-DD sekian hari. */
export const shiftDate = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/** "2026-12-24" -> "24/12/2026", dan "2026-12" -> "12/2026". */
export const slashDate = (date: string) => date.split("-").reverse().join("/");

/** Batas [start, end) dari awal tanggal `from` sampai akhir tanggal `to` dalam WIB. */
export const dateRange = (from: string, to: string) => ({
  start: new Date(`${from}T00:00:00+07:00`),
  end: new Date(`${shiftDate(to, 1)}T00:00:00+07:00`),
});

/** Tengah hari WIB pada tanggal itu. Dipakai saat pengguna hanya memilih tanggal, tanpa jam. */
export const wibNoon = (date: string) => new Date(`${date}T12:00:00+07:00`);

/** Batas [start, end) sebuah bulan dalam WIB. */
export function monthRange(month: string): { start: Date; end: Date } {
  if (!isMonth(month)) throw new Error(`Format bulan harus YYYY-MM: ${month}`);
  const [y, m] = month.split("-").map(Number);
  const start = new Date(`${month}-01T00:00:00+07:00`);
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  const end = new Date(`${next}-01T00:00:00+07:00`);
  return { start, end };
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const idx = y * 12 + (m - 1) + delta;
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}`;
}

export function formatRupiah(n: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}
