import type { SVGProps } from "react";
import { categoryEmoji } from "@/lib/finance/category-style";
import { BOOTSTRAP_ICONS } from "./bootstrap-icons.generated";

type P = SVGProps<SVGSVGElement>;

function Svg(props: P) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    />
  );
}

/** Ikon Bootstrap: kotak 16x16, diisi warna teks. */
function Bi({ name, ...props }: P & { name: string }) {
  return (
    <svg viewBox="0 0 16 16" width="22" height="22" fill="currentColor" aria-hidden="true" {...props}>
      {BOOTSTRAP_ICONS[name].map((p, i) => (
        <path key={i} d={p.d} fillRule={p.evenodd ? "evenodd" : undefined} />
      ))}
    </svg>
  );
}

// Ikon umum memakai Bootstrap Icons (data dibuat oleh `npm run icons`, daftar ikonnya ada di scripts/gen-icons.mjs).
export const ChatIcon = (p: P) => <Bi name="chat" {...p} />;
export const PlusIcon = (p: P) => <Bi name="plus" {...p} />;
export const CameraIcon = (p: P) => <Bi name="camera" {...p} />;
export const ChevronIcon = (p: P) => <Bi name="chevron" {...p} />;
export const MoonIcon = (p: P) => <Bi name="moon" {...p} />;
export const EyeIcon = (p: P) => <Bi name="eye" {...p} />;
export const EyeOffIcon = (p: P) => <Bi name="eyeOff" {...p} />;
export const CheckIcon = (p: P) => <Bi name="check" {...p} />;
export const MailIcon = (p: P) => <Bi name="mail" {...p} />;
export const LockIcon = (p: P) => <Bi name="lock" {...p} />;
export const UserIcon = (p: P) => <Bi name="user" {...p} />;
export const SearchIcon = (p: P) => <Bi name="search" {...p} />;
export const PieIcon = (p: P) => <Bi name="pie" {...p} />;
const InfoIcon = (p: P) => <Bi name="info" {...p} />;
export const TrashIcon = (p: P) => <Bi name="trash" {...p} />;
export const StarsIcon = (p: P) => <Bi name="stars" {...p} />;
export const BoltIcon = (p: P) => <Bi name="bolt" {...p} />;
export const BellIcon = (p: P) => <Bi name="bell" {...p} />;
export const ShieldIcon = (p: P) => <Bi name="shield" {...p} />;
export const CardIcon = (p: P) => <Bi name="card" {...p} />;
export const KeyIcon = (p: P) => <Bi name="key" {...p} />;
export const PersonLockIcon = (p: P) => <Bi name="personLock" {...p} />;
export const GlobeIcon = (p: P) => <Bi name="globe" {...p} />;
export const GearIcon = (p: P) => <Bi name="gear" {...p} />;
export const WarnIcon = (p: P) => <Bi name="warn" {...p} />;
export const PencilIcon = (p: P) => <Bi name="pencil" {...p} />;
export const TagIcon = (p: P) => <Bi name="tag" {...p} />;
export const DownloadIcon = (p: P) => <Bi name="download" {...p} />;
export const FileTextIcon = (p: P) => <Bi name="fileText" {...p} />;
export const CloudIcon = (p: P) => <Bi name="cloud" {...p} />;
export const DatabaseIcon = (p: P) => <Bi name="database" {...p} />;
export const SendIcon = (p: P) => <Bi name="send" {...p} />;
export const BankIcon = (p: P) => <Bi name="bank" {...p} />;
export const PhoneIcon = (p: P) => <Bi name="phone" {...p} />;
export const CashIcon = (p: P) => <Bi name="cash" {...p} />;
export const QrIcon = (p: P) => <Bi name="qr" {...p} />;
export const TransferIcon = (p: P) => <Bi name="transfer" {...p} />;
export const PlaceIcon = (p: P) => <Bi name="place" {...p} />;

// Ikon jenis transaksi mengikuti template: kartu, tumpukan koin, tagihan, kantong uang.
const Rp = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight="700" fill="currentColor" stroke="none">
    Rp
  </text>
);
const SpendIcon = (p: P) => (
  <Svg strokeWidth="1.8" {...p}>
    <path d="M11.500 19H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3.500M3 9.500h16M6.500 15h3" />
    <circle cx="17.500" cy="16.500" r="4" />
    <path d="M16 16.500h3" />
  </Svg>
);
const IncomeIcon = (p: P) => (
  <Svg strokeWidth="1.8" {...p}>
    <ellipse cx="9" cy="5.500" rx="5.500" ry="2.200" />
    <path d="M3.500 5.500v11.300c0 1.200 2.200 2.100 5 2.200M14.500 5.500v5M3.500 9.300c0 1.200 2.500 2.200 5.500 2.200M3.500 13c0 1.200 2.200 2.100 5 2.200" />
    <ellipse cx="15.500" cy="14" rx="5" ry="2" />
    <path d="M10.500 14v5c0 1.100 2.200 2 5 2s5-.9 5-2v-5M10.500 16.500c0 1.100 2.200 2 5 2s5-.9 5-2" />
  </Svg>
);
const BillIcon = (p: P) => (
  <Svg strokeWidth="1.8" {...p}>
    <path d="M5 3h10a2 2 0 0 1 2 2v14a2 2 0 0 0 2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
    <path d="M17 9h2a2 2 0 0 1 2 2v8a2 2 0 0 1-4 0M6.500 14h7M6.500 17.500h4.500" />
    <Rp x={10} y={10.500} size={6.500} />
  </Svg>
);
const SavingIcon = (p: P) => (
  <Svg strokeWidth="1.8" {...p}>
    <path d="M9 3h6l-1.500 4h-3Z" />
    <path d="M10.500 7C7 9 4 12.500 4 16.500 4 20 7 21 12 21s8-1 8-4.500C20 12.500 17 9 13.500 7" />
    <Rp x={12} y={17} size={8} />
  </Svg>
);

/** Ikon dan warna lingkaran tiap jenis transaksi, dipakai di Beranda, Transaksi, dan Statistik. */
export const TX_KINDS = {
  keluar: { Icon: SpendIcon, tone: "bg-[#eaebff] text-[#304ffe] dark:bg-[#1e2969] dark:text-[#8c9eff]" },
  masuk: { Icon: IncomeIcon, tone: "bg-[#e8f5e9] text-[#388e3d] dark:bg-[#284a2a] dark:text-[#66bb6a]" },
  tagihan: { Icon: BillIcon, tone: "bg-[#fff6d1] text-[#c77700] dark:bg-[#5c551c] dark:text-[#ff9800]" },
  tabungan: { Icon: SavingIcon, tone: "bg-[#fdebd9] text-[#c75b00] dark:bg-[#66400c] dark:text-[#ff9100]" },
};

/** Notifikasi sesuai design system: error, sukses, peringatan, atau info. */
export function Alert({ tone, children }: { tone: "error" | "success" | "warning" | "info"; children: React.ReactNode }) {
  const Icon = tone === "success" ? CheckIcon : InfoIcon;
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`alert alert-${tone}`}>
      <Icon width={18} height={18} />
      <span>{children}</span>
    </p>
  );
}

/** Warna lingkaran kategori, dipilih stabil dari nama supaya kategori yang sama selalu sewarna. */
const TONES = [
  "bg-[#e8ecff] dark:bg-[#1e2858]",
  "bg-[#dcf5ec] dark:bg-[#123b34]",
  "bg-[#fdebd9] dark:bg-[#40280f]",
  "bg-[#fde4ef] dark:bg-[#401a30]",
  "bg-[#dff1fb] dark:bg-[#0f3246]",
  "bg-[#f4e6fd] dark:bg-[#33194a]",
];

/**
 * Nominal besar yang selalu satu baris: hurufnya mengecil mengikuti lebar kotak, jadi angka panjang tidak terpotong
 * di layar kecil. `text` menentukan ukurannya; `children` boleh berbeda, misalnya angka yang sedang berhitung naik.
 */
export function FitLine({ text, children }: { text: string; children?: React.ReactNode }) {
  return (
    <span className="@container block w-full whitespace-nowrap">
      {/* 0,64em = lebar rata-rata satu karakter nominal di huruf Poppins. */}
      <span style={{ fontSize: `min(1em, ${(100 / (text.length * 0.64)).toFixed(2)}cqi)` }}>{children ?? text}</span>
    </span>
  );
}

/** Lingkaran emoji kategori. Warnanya pilihan pengguna untuk kategori kustom, atau ditentukan dari nama. */
export function CategoryAvatar({ name, size = 40, emoji, color }: { name: string; size?: number; emoji?: string | null; color?: string | null }) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size * 0.5, background: color ?? undefined }}
      className={`grid shrink-0 place-items-center rounded-full leading-none ${color ? "" : TONES[h % TONES.length]}`}
    >
      {categoryEmoji(name, emoji)}
    </span>
  );
}

/** Nama kategori dengan emojinya di depan. `children` adalah nama yang sudah diterjemahkan. */
export function CategoryLabel({ name, emoji, children }: { name: string; emoji?: string | null; children: React.ReactNode }) {
  return (
    <>
      <span aria-hidden="true" className="mr-1.5">
        {categoryEmoji(name, emoji)}
      </span>
      {children}
    </>
  );
}
