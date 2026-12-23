const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function isMonth(value: string): boolean {
  return MONTH_RE.test(value);
}

/** Bulan berjalan dalam WIB, format YYYY-MM. */
export function currentMonth(now = new Date()): string {
  const wib = new Date(now.getTime() + 7 * 3600 * 1000);
  return wib.toISOString().slice(0, 7);
}

/** Tanggal hari ini dalam WIB, format YYYY-MM-DD. */
export function currentDate(now = new Date()): string {
  return new Date(now.getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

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
