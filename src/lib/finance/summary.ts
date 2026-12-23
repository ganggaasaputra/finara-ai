// Ringkasan murni (tanpa database) untuk grafik dan label. Angka selalu dihitung di kode, bukan oleh AI.

const wib = (date: Date) => new Date(date.getTime() + 7 * 3600 * 1000);

/** Jumlah per minggu dalam satu bulan: 1–7, 8–14, 15–21, 22–28, 29–akhir. */
export function weekBuckets(items: { at: Date; amount: number }[], month: string) {
  const [y, m] = month.split("-").map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const buckets = [];
  for (let from = 1; from <= days; from += 7) {
    const to = Math.min(from + 6, days);
    buckets.push({ label: from === to ? String(from) : `${from}-${to}`, from, to, total: 0 });
  }
  for (const item of items) {
    const day = wib(item.at).getUTCDate();
    const bucket = buckets.find((b) => day >= b.from && day <= b.to);
    if (bucket) bucket.total += item.amount;
  }
  return buckets.map(({ label, total }) => ({ label, total }));
}

/** 1.250.000 -> "1,3 jt"; untuk label grafik yang sempit. */
export const compactRupiah = (n: number) =>
  new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 }).format(n);

/** "22 Des, 19.20" dalam WIB. */
export const shortDateTime = (date: Date, tag = "id-ID") =>
  new Intl.DateTimeFormat(tag, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(date);
