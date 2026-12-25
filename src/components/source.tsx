import Image from "next/image";
import { BankIcon, CardIcon, CashIcon, PhoneIcon, QrIcon, TransferIcon } from "@/components/ui";
import { brandOf } from "@/lib/finance/sources";

// Tampilan sumber dana: logo merek dan keterangan "lewat mana" di riwayat.

const KIND_ICON = { cash: CashIcon, bank: BankIcon, ewallet: PhoneIcon, card: CardIcon };

/** Logo sumber dana, atau ikon jenisnya bila mereknya di luar daftar. */
export function SourceAvatar({ kind, brand, size = 40 }: { kind: keyof typeof KIND_ICON; brand?: string | null; size?: number }) {
  const borderRadius = size * 0.25;
  const known = brandOf(brand);
  if (known) {
    // Garis tipisnya membuat logo berlatar putih tetap terlihat batasnya.
    return <Image src={`/brands/${known.logo ?? brand}.webp`} alt="" width={size} height={size} unoptimized style={{ borderRadius }} className="shrink-0 ring-1 ring-line" />;
  }
  const Icon = KIND_ICON[kind];
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, borderRadius }}
      className={`grid shrink-0 place-items-center ${kind === "cash" ? "bg-gain-soft text-gain" : "bg-accent-soft text-accent"}`}
    >
      <Icon width={size * 0.5} height={size * 0.5} />
    </span>
  );
}

const METHOD_ICON: Record<string, typeof CashIcon> = { cash: CashIcon, qris: QrIcon, transfer: TransferIcon, card: CardIcon };

/** Keterangan kecil di baris riwayat, misalnya "QRIS GoPay". Teksnya dari fundLabel. */
export function FundTag({ label, method, kind, brand }: { label: string; method: string | null; kind: string; brand: string | null }) {
  const Icon = METHOD_ICON[method ?? ""] ?? KIND_ICON[kind as keyof typeof KIND_ICON] ?? CashIcon;
  return (
    <span className="inline-flex min-w-0 max-w-full items-center gap-1.5 text-[0.8125rem] text-muted">
      {brandOf(brand) ? <SourceAvatar kind="bank" brand={brand} size={16} /> : <Icon width={14} height={14} className="shrink-0" />}
      <span className="truncate">{label}</span>
    </span>
  );
}
