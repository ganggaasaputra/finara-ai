import type { SVGProps } from "react";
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
export const HomeIcon = (p: P) => <Bi name="home" {...p} />;
export const ListIcon = (p: P) => <Bi name="list" {...p} />;
export const ChatIcon = (p: P) => <Bi name="chat" {...p} />;
export const PlusIcon = (p: P) => <Bi name="plus" {...p} />;
export const CameraIcon = (p: P) => <Bi name="camera" {...p} />;
export const ArrowDownIcon = (p: P) => <Bi name="arrowDown" {...p} />;
export const ArrowUpIcon = (p: P) => <Bi name="arrowUp" {...p} />;
export const ChevronIcon = (p: P) => <Bi name="chevron" {...p} />;
export const SunIcon = (p: P) => <Bi name="sun" {...p} />;
export const MoonIcon = (p: P) => <Bi name="moon" {...p} />;
export const EyeIcon = (p: P) => <Bi name="eye" {...p} />;
export const EyeOffIcon = (p: P) => <Bi name="eyeOff" {...p} />;
export const CheckIcon = (p: P) => <Bi name="check" {...p} />;
export const MailIcon = (p: P) => <Bi name="mail" {...p} />;
export const LockIcon = (p: P) => <Bi name="lock" {...p} />;
export const UserIcon = (p: P) => <Bi name="user" {...p} />;
export const SearchIcon = (p: P) => <Bi name="search" {...p} />;
export const WalletIcon = (p: P) => <Bi name="wallet" {...p} />;
export const PieIcon = (p: P) => <Bi name="pie" {...p} />;
export const InfoIcon = (p: P) => <Bi name="info" {...p} />;
export const HelpIcon = (p: P) => <Bi name="help" {...p} />;
export const TrashIcon = (p: P) => <Bi name="trash" {...p} />;
export const CashCoinIcon = (p: P) => <Bi name="cashCoin" {...p} />;
export const RobotIcon = (p: P) => <Bi name="robot" {...p} />;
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

/** Ikon dan warna lingkaran tiap jenis transaksi, dipakai di Beranda dan halaman statistik. */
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

export const SendIcon = (p: P) => <Bi name="send" {...p} />;

/** Warna lingkaran kategori, dipilih stabil dari nama supaya kategori yang sama selalu sewarna. */
const TONES = [
  "bg-[#e8ecff] text-[#304ffe] dark:bg-[#1e2858] dark:text-[#a5b4ff]",
  "bg-[#dcf5ec] text-[#0f7f56] dark:bg-[#123b34] dark:text-[#3fdca4]",
  "bg-[#fdebd9] text-[#b4570b] dark:bg-[#40280f] dark:text-[#ffb36b]",
  "bg-[#fde4ef] text-[#be2a6a] dark:bg-[#401a30] dark:text-[#ff8fbf]",
  "bg-[#dff1fb] text-[#0b6a9c] dark:bg-[#0f3246] dark:text-[#6cc8f5]",
  "bg-[#f4e6fd] text-[#8a30c4] dark:bg-[#33194a] dark:text-[#cf8dff]",
];

/** Kategori kustom membawa emoji dan warna pilihan pengguna; kategori bawaan memakai huruf pertama dengan warna dari nama. */
export function CategoryAvatar({ name, size = 40, emoji, color }: { name: string; size?: number; emoji?: string | null; color?: string | null }) {
  if (emoji && color) {
    return (
      <span aria-hidden="true" style={{ width: size, height: size, background: color, fontSize: size * 0.5 }} className="grid shrink-0 place-items-center rounded-full leading-none">
        {emoji}
      </span>
    );
  }
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`grid shrink-0 place-items-center rounded-full font-display text-sm font-bold ${TONES[h % TONES.length]}`}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
