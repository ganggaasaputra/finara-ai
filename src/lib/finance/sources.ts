import { tr, type T } from "@/lib/i18n/translate";

// Sumber dana dan cara bayar. Hanya data dan teks, jadi bisa dipakai di server maupun browser.
// Di database, sumber dana adalah baris Account dan cara bayar adalah Transaction.method.

/** Jenis yang bisa ditambahkan pengguna. Dompet tunai ("cash") selalu ada dan tidak bisa dihapus. */
export const SOURCE_KINDS = ["bank", "ewallet", "card"] as const;
export type SourceKind = (typeof SOURCE_KINDS)[number];

export const KIND_LABEL: Record<SourceKind, string> = { bank: tr("M-banking"), ewallet: tr("Dompet digital"), card: tr("Kartu") };

export type Source = { id: string; kind: SourceKind; name: string; brand: string | null; last4: string | null };

export const MAX_SOURCES = 20;
export const SOURCE_NAME_MAX = 30;

/** `logo` = nama berkas logonya, bila berbeda dari id merek. */
type Brand = { kind: SourceKind; label: string; logo?: string };

/** Pilihan cepat saat menambah sumber dana. Logonya ada di public/brands/<logo atau id>.webp, 144 x 144 px. */
const BRANDS: Record<string, Brand> = {
  bca: { kind: "bank", label: "BCA", logo: "mybca" },
  bri: { kind: "bank", label: "BRI" },
  bni: { kind: "bank", label: "BNI" },
  mandiri: { kind: "bank", label: "Mandiri" },
  bsi: { kind: "bank", label: "BSI" },
  btn: { kind: "bank", label: "BTN" },
  cimb: { kind: "bank", label: "CIMB Niaga" },
  permata: { kind: "bank", label: "Permata" },
  seabank: { kind: "bank", label: "SeaBank" },
  jago: { kind: "bank", label: "Bank Jago" },
  jenius: { kind: "bank", label: "Jenius" },
  gopay: { kind: "ewallet", label: "GoPay" },
  ovo: { kind: "ewallet", label: "OVO" },
  dana: { kind: "ewallet", label: "DANA" },
  shopeepay: { kind: "ewallet", label: "ShopeePay" },
  linkaja: { kind: "ewallet", label: "LinkAja" },
  visa: { kind: "card", label: "Visa" },
  mastercard: { kind: "card", label: "Mastercard" },
  gpn: { kind: "card", label: "GPN" },
};

export const brandsOf = (kind: SourceKind) => Object.entries(BRANDS).flatMap(([id, b]) => (b.kind === kind ? [{ id, ...b }] : []));

/** null bila mereknya di luar daftar. */
export const brandOf = (id: string | null | undefined): Brand | null => (id && Object.hasOwn(BRANDS, id) ? BRANDS[id] : null);

export const METHODS = ["cash", "qris", "transfer", "card", "other"] as const;
export type Method = (typeof METHODS)[number];

export const METHOD_LABEL: Record<Method, string> = {
  cash: tr("Tunai"),
  qris: "QRIS",
  transfer: "Transfer",
  card: tr("Kartu"),
  other: tr("Lainnya"),
};

/** Cara bayar dari database. null bila kosong atau tidak dikenal. */
export const asMethod = (value: string | null | undefined): Method | null => METHODS.find((m) => m === value) ?? null;

/** Cara bayar yang masuk akal untuk tiap jenis sumber. Kalau hanya satu, pengguna tidak perlu memilih. */
export function methodsOf(kind: string): Method[] {
  if (kind === "bank" || kind === "ewallet") return ["qris", "transfer", "other"];
  return kind === "card" ? ["card"] : ["cash"];
}

/** Pilihan awal: dompet digital paling sering untuk QRIS, sedangkan bank dan uang masuk lewat transfer. */
export function usualMethod(kind: SourceKind, type: "EXPENSE" | "INCOME"): Method {
  if (kind === "card") return "card";
  return kind === "ewallet" && type === "EXPENSE" ? "qris" : "transfer";
}

/** Pilihan pengguna di form. `sourceId` kosong berarti tunai. */
export type Fund = { sourceId: string; method: Method };
export const CASH: Fund = { sourceId: "", method: "cash" };

/** "Tunai", "QRIS GoPay", "Transfer BCA", atau "Visa". null bila catatannya tidak menyebut sumber dana. */
export function fundLabel(account: { kind: string; name: string }, method: string | null, t: T): string | null {
  const how = method === "qris" || method === "transfer" ? METHOD_LABEL[method] : null;
  if (account.kind === "cash") return method === "cash" ? t(METHOD_LABEL.cash) : how;
  return how ? `${how} ${account.name}` : account.name;
}

/**
 * Cocokkan sebutan di kalimat atau struk ("gopay", "bca") dengan sumber dana milik pengguna.
 * null bila tidak ada, atau bila lebih dari satu sama-sama cocok, supaya tidak salah tebak.
 */
function matchSource(sources: Source[], said: string): Source | null {
  const text = said.trim().toLowerCase();
  if (text.length < 2) return null;
  const only = (hits: Source[]) => (hits.length === 1 ? hits[0] : null);
  const names = (s: Source) => [s.name, brandOf(s.brand)?.label ?? s.name].map((n) => n.toLowerCase());
  return (
    sources.find((s) => s.name.toLowerCase() === text) ??
    only(sources.filter((s) => names(s).includes(text))) ??
    only(sources.filter((s) => names(s).some((n) => n.includes(text) || text.includes(n))))
  );
}

/** Terjemahkan sebutan sumber dana dari AI. Yang tidak disebut tetap kosong, tidak dianggap tunai. */
export function readFund(sources: Source[], said: string, how: string): { source: Source | null; method: Method | null; unknownSource: string } {
  const mentioned = how === "qris" || how === "transfer" ? how : null;
  const source = matchSource(sources, said);
  if (source) return { source, method: source.kind === "card" ? "card" : mentioned, unknownSource: "" };
  if (/\b(tunai|cash|kontan)\b/i.test(said)) return { source: null, method: "cash", unknownSource: "" };
  return { source: null, method: mentioned, unknownSource: said.trim() };
}
