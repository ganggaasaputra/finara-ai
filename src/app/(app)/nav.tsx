"use client";

import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { useT } from "@/lib/i18n/provider";
import { tr } from "@/lib/i18n/translate";
import { scanReceipt } from "./transactions/receipt-actions";
import { ReceiptScanner, ScanIcon } from "./transactions/receipt-scanner";

// Ikon tab bawah digambar mengikuti template, pada kanvas 320x320. Aktif = versi terisi.
function TabIcon({ active, children }: { active?: boolean; children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 320 320"
      width="28"
      height="28"
      fill={active ? "currentColor" : "none"}
      stroke={active ? "none" : "currentColor"}
      strokeWidth="18"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const Home = ({ active }: { active: boolean }) => (
  <TabIcon active={active}>
    <path d="M142 58Q156 46 170 58L248 124Q262 136 262 154V236Q262 262 236 262H188V204C188 184 174 172 156 172S124 184 124 204V262H74Q48 262 48 236V154Q48 136 62 124Z" />
  </TabIcon>
);

const Pie = ({ active }: { active: boolean }) => (
  <TabIcon active={active}>
    <path d="M136 72C87 77 49 118 49 167C49 220 92 262 145 262C193 262 232 228 239 182Q240 173 231 173H150Q136 173 136 159Z" />
    <path d="M168 62Q168 50 180 52C221 58 250 91 256 132Q258 146 244 146H182Q168 146 168 132Z" />
  </TabIcon>
);

const Chat = ({ active }: { active: boolean }) => (
  <TabIcon active={active}>
    <path d="M64 204C58 190 55 174 55 157C55 101 100 56 156 56S257 101 257 157S212 258 156 258C138 258 121 253 106 246L62 259Q47 262 51 247Z" />
  </TabIcon>
);

const Person = ({ active }: { active: boolean }) => (
  <TabIcon active={active}>
    <circle cx="157" cy="95" r={active ? 46 : 42} />
    <path d="M118 165H196C222 165 240 190 240 222Q240 262 200 262H114Q74 262 74 222C74 190 92 165 118 165Z" />
  </TabIcon>
);

type TopShape = { shape: string[]; detail?: string; spark?: string };

/**
 * Ikon menu header: bentuk dan gaya yang sama dengan tab HP (garis bulat, terisi saat aktif), dipotong rapat supaya
 * tetap tegas di ukuran kecil. `detail` (garis) dan `spark` (bintang) digambar di atasnya, berwarna latar saat terisi.
 */
function TopIcon({ active, shape, detail, spark }: TopShape & { active: boolean }) {
  return (
    <svg
      viewBox="36 36 240 240"
      width="20"
      height="20"
      fill={active ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="20"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="hidden shrink-0 lg:block"
    >
      {shape.map((d) => (
        <path key={d} d={d} />
      ))}
      {detail && <path d={detail} fill="none" stroke={active ? "var(--surface)" : "currentColor"} />}
      {spark && <path d={spark} fill={active ? "var(--surface)" : "currentColor"} stroke="none" />}
    </svg>
  );
}

const TOP: ({ href: string; label: string } & TopShape)[] = [
  {
    href: "/dashboard",
    label: tr("Beranda"),
    shape: ["M142 58Q156 46 170 58L248 124Q262 136 262 154V236Q262 262 236 262H188V204C188 184 174 172 156 172S124 184 124 204V262H74Q48 262 48 236V154Q48 136 62 124Z"],
  },
  {
    href: "/spending",
    label: tr("Statistik"),
    shape: [
      "M136 72C87 77 49 118 49 167C49 220 92 262 145 262C193 262 232 228 239 182Q240 173 231 173H150Q136 173 136 159Z",
      "M178 62Q178 50 190 53C225 62 250 87 257 122Q259 134 247 134H192Q178 134 178 120Z",
    ],
  },
  {
    href: "/transactions",
    label: tr("Transaksi"),
    shape: ["M106 50H206Q246 50 246 90V250Q246 264 234 256L212 241Q204 236 196 241L164 260Q156 265 148 260L116 241Q108 236 100 241L78 256Q66 264 66 250V90Q66 50 106 50Z"],
    detail: "M114 116H198M114 170H164",
  },
  {
    href: "/chat",
    label: tr("Tanya AI"),
    shape: ["M64 204C58 190 55 174 55 157C55 101 100 56 156 56S257 101 257 157S212 258 156 258C138 258 121 253 106 246L62 259Q47 262 51 247Z"],
    spark: "M156 104Q164 149 209 157Q164 165 156 210Q148 165 103 157Q148 149 156 104Z",
  },
];

const LEFT = [
  { href: "/dashboard", label: tr("Beranda"), Icon: Home },
  { href: "/spending", label: tr("Statistik"), Icon: Pie },
];
const RIGHT = [
  { href: "/chat", label: tr("Tanya AI"), Icon: Chat },
  { href: "/account", label: tr("Akun"), Icon: Person },
];

function useActive() {
  const pathname = usePathname();
  return (href: string) => pathname === href || pathname.startsWith(href + "/");
}

/** Menu di header untuk layar lebar. */
export function TopNav() {
  const t = useT();
  const isActive = useActive();
  return (
    <nav aria-label={t("Menu utama")} className="hidden gap-1 rounded-full bg-paper p-1 md:flex">
      {TOP.map(({ href, label, ...icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={isActive(href) ? "page" : undefined}
          className={`flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium transition-colors lg:px-4 ${
            isActive(href) ? "bg-surface text-accent shadow-sm" : "text-muted hover:text-ink"
          }`}
        >
          {/* Ikon baru muncul kalau tempatnya cukup, supaya teks menu tidak terlipat. */}
          <TopIcon active={isActive(href)} {...icon} />
          {t(label)}
        </Link>
      ))}
    </nav>
  );
}

/** Tab bawah untuk HP, dengan tombol scan struk di tengah. */
export function BottomNav() {
  const t = useT();
  const isActive = useActive();
  // Disembunyikan di ruang chat (ada kolom pesan) dan di alur catat pembayaran.
  const hidden = ["/chat/room", "/pay"].includes(usePathname());
  const tab = ({ href, label, Icon }: (typeof LEFT)[number] | (typeof RIGHT)[number]) => {
    const active = isActive(href);
    return (
      <Link
        key={href}
        href={href}
        aria-label={t(label)}
        aria-current={active ? "page" : undefined}
        // text-(--accent): biru yang sama di mode terang dan gelap, bukan warna teks aksen.
        className={`relative grid place-items-center ${active ? "text-(--accent)" : "text-muted"}`}
      >
        <Icon active={active} />
        {active && <span aria-hidden="true" className="absolute top-[calc(50%+16px)] h-1 w-1 rounded-full bg-accent" />}
      </Link>
    );
  };

  if (hidden) return null;

  return (
    <nav
      aria-label={t("Menu utama")}
      className="fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-10 mx-auto grid h-16 max-w-md grid-cols-5 rounded-xl bg-surface shadow-[0_4px_24px_rgba(15,21,53,0.1)] md:hidden"
    >
      {LEFT.map(tab)}
      {/* Langsung membuka kamera di atas halaman ini, tanpa pindah halaman. */}
      <ReceiptScanner icon={<ScanIcon />} scan={scanReceipt} className="grid place-items-center rounded-xl bg-accent text-accent-ink" />
      {RIGHT.map(tab)}
    </nav>
  );
}
