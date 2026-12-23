// Tebakan kategori dari kata kunci: gratis dan instan, jadi dicoba lebih dulu sebelum memanggil AI.
// Murni fungsi tanpa akses database, aman dipakai di sisi klien.

export type Kind = "EXPENSE" | "INCOME";

const RULES: { category: string; kind: Kind; words: string[] }[] = [
  {
    category: "Makan",
    kind: "EXPENSE",
    words: ["makan", "minum", "kopi", "nasi", "ayam", "bakso", "mie", "sarapan", "lunch", "dinner", "warteg", "cafe", "resto", "restoran", "jajan", "snack", "boba", "gofood", "grabfood", "shopeefood", "starbucks", "kfc", "mcd"],
  },
  {
    category: "Transport",
    kind: "EXPENSE",
    words: ["bensin", "pertamax", "pertalite", "parkir", "tol", "ojek", "gojek", "grab", "gocar", "taksi", "bus", "kereta", "krl", "mrt", "transjakarta", "tiket", "servis motor", "service motor", "ongkos"],
  },
  {
    category: "Belanja",
    kind: "EXPENSE",
    words: ["belanja", "beli", "shopee", "tokopedia", "lazada", "indomaret", "alfamart", "supermarket", "baju", "sepatu", "tas", "skincare", "sabun", "sembako"],
  },
  {
    category: "Tagihan",
    kind: "EXPENSE",
    words: ["listrik", "pln", "token", "air pdam", "pdam", "internet", "wifi", "indihome", "pulsa", "paket data", "cicilan", "kontrakan", "kos", "sewa", "asuransi", "pajak", "bpjs", "netflix", "spotify", "langganan"],
  },
  {
    category: "Hiburan",
    kind: "EXPENSE",
    words: ["nonton", "bioskop", "game", "konser", "karaoke", "wisata", "liburan", "hotel", "healing"],
  },
  {
    category: "Kesehatan",
    kind: "EXPENSE",
    words: ["dokter", "obat", "apotek", "klinik", "rumah sakit", "rs", "vitamin", "gigi", "lab"],
  },
  {
    category: "Pendidikan",
    kind: "EXPENSE",
    words: ["sekolah", "kuliah", "spp", "ukt", "kursus", "buku", "les", "bootcamp", "seminar", "udemy"],
  },
  { category: "Gaji", kind: "INCOME", words: ["gaji", "salary", "payroll", "thr", "bonus", "tunjangan", "upah"] },
  { category: "Freelance", kind: "INCOME", words: ["freelance", "proyek", "project", "honor", "fee", "komisi", "jasa"] },
];

const normalize = (s: string) => ` ${s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim()} `;

/** Cari kategori dari kata kunci pada catatan. Mengembalikan null bila tidak ada yang cocok. */
export function suggestByKeyword(note: string): { category: string; kind: Kind } | null {
  const text = normalize(note);
  if (text.trim().length < 3) return null;
  for (const rule of RULES) {
    if (rule.words.some((w) => text.includes(` ${w} `))) return { category: rule.category, kind: rule.kind };
  }
  return null;
}
