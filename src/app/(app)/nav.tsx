"use client";

import Link from "@/components/link";
import { TabLens, useTabs } from "@/components/tab-lens";
import { usePathname } from "next/navigation";
import { useState } from "react";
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

// Dipakai juga oleh menu header.
const HOME = "M142 58Q156 46 170 58L248 124Q262 136 262 154V236Q262 262 236 262H188V204C188 184 174 172 156 172S124 184 124 204V262H74Q48 262 48 236V154Q48 136 62 124Z";
const RECEIPT = "M106 50H206Q246 50 246 90V250Q246 264 234 256L212 241Q204 236 196 241L164 260Q156 265 148 260L116 241Q108 236 100 241L78 256Q66 264 66 250V90Q66 50 106 50Z";
const RECEIPT_LINES = "M114 116H198M114 170H164";

const Home = ({ active }: { active: boolean }) => (
  <TabIcon active={active}>
    <path d={HOME} />
  </TabIcon>
);

const Pie = ({ active }: { active: boolean }) => (
  <TabIcon active={active}>
    <path d="M136 72C87 77 49 118 49 167C49 220 92 262 145 262C193 262 232 228 239 182Q240 173 231 173H150Q136 173 136 159Z" />
    <path d="M168 62Q168 50 180 52C221 58 250 91 256 132Q258 146 244 146H182Q168 146 168 132Z" />
  </TabIcon>
);

const Receipt = ({ active }: { active: boolean }) => (
  <TabIcon active={active}>
    <path d={RECEIPT} />
    <path d={RECEIPT_LINES} fill="none" stroke={active ? "var(--surface-solid)" : "currentColor"} />
  </TabIcon>
);

const Person = ({ active }: { active: boolean }) => (
  <TabIcon active={active}>
    <circle cx="157" cy="95" r={active ? 46 : 42} />
    <path d="M118 165H196C222 165 240 190 240 222Q240 262 200 262H114Q74 262 74 222C74 190 92 165 118 165Z" />
  </TabIcon>
);

type TopShape = { shape: string[]; detail?: string };

/**
 * Ikon menu header: bentuk dan gaya yang sama dengan tab HP (garis bulat, terisi saat aktif), dipotong rapat supaya
 * tetap tegas di ukuran kecil. `detail` (garis) digambar di atasnya, berwarna latar saat terisi.
 */
function TopIcon({ active, shape, detail }: TopShape & { active: boolean }) {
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
      {detail && <path d={detail} fill="none" stroke={active ? "var(--surface-solid)" : "currentColor"} />}
    </svg>
  );
}

const TOP: ({ href: string; label: string } & TopShape)[] = [
  {
    href: "/dashboard",
    label: tr("Beranda"),
    shape: [HOME],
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
    shape: [RECEIPT],
    detail: RECEIPT_LINES,
  },
  {
    href: "/chat",
    label: tr("Tanya AI"),
    // Robot: kepala, lalu antena dan kedua telinga. Mata dan senyumnya di `detail`.
    shape: ["M112 82H200Q244 82 244 126V196Q244 240 200 240H112Q68 240 68 196V126Q68 82 112 82Z", "M156 82V54M46 144V178M266 144V178"],
    detail: "M122 142V160M190 142V160M130 190Q156 212 182 190",
  },
];

const LEFT = [
  { href: "/dashboard", label: tr("Beranda"), Icon: Home },
  { href: "/spending", label: tr("Statistik"), Icon: Pie },
];
const RIGHT = [
  { href: "/transactions", label: tr("Transaksi"), Icon: Receipt },
  { href: "/account", label: tr("Akun"), Icon: Person },
];
// Lima kolom di menu bawah. Kolom tengah berisi tombol scan, bukan tab.
const BOTTOM = [LEFT[0].href, LEFT[1].href, null, RIGHT[0].href, RIGHT[1].href];

const ROOM = "/chat/room";

/** Halaman fitur yang bukan menu utama. Menu yang memuatnya tetap menyala selama halaman itu dibuka. */
const PARENT: Record<string, string> = { "/budget": "/dashboard", "/goals": "/dashboard", "/checkup": "/dashboard", "/consult": "/dashboard", "/report": "/spending", "/score": "/spending" };

const isAt = (pathname: string, href: string | null) => href !== null && (pathname === href || PARENT[pathname] === href || pathname.startsWith(href + "/"));

/** Menu di header untuk layar lebar. */
export function TopNav() {
  const t = useT();
  const pathname = usePathname();
  const { shown, pending, go } = useTabs(TOP.findIndex(({ href }) => isAt(pathname, href)));
  return (
    <nav aria-label={t("Menu utama")} className="relative hidden grid-cols-4 rounded-full bg-paper md:grid">
      <TabLens index={shown} count={TOP.length} pending={pending} gap={4} className="rounded-full" />
      {TOP.map(({ href, label, ...icon }, i) => (
        <Link
          key={href}
          href={href}
          onNavigate={go(i, href)}
          aria-current={isAt(pathname, href) ? "page" : undefined}
          className={`relative flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 text-sm font-medium transition-[color,scale] duration-300 lg:px-4 ${
            shown === i ? "text-accent" : "text-muted hover:text-ink"
          }`}
        >
          {/* Ikon baru muncul kalau tempatnya cukup, supaya teks menu tidak terlipat. */}
          <TopIcon active={shown === i} {...icon} />
          {t(label)}
        </Link>
      ))}
    </nav>
  );
}

/** Tab bawah untuk HP. Barnya melekuk di tengah, dan tombol scan struk melayang di lekukan itu. Tanya AI dibuka dari Beranda. */
export function BottomNav() {
  const t = useT();
  const pathname = usePathname();
  // Menu yang baru muncul (keluar dari ruang chat, atau baru masuk aplikasi) naik dari bawah layar. Gerakannya di globals.css.
  const [at, setAt] = useState({ pathname, rising: true });
  if (at.pathname !== pathname) setAt({ pathname, rising: at.pathname === ROOM });
  const { shown, pending, go } = useTabs(BOTTOM.findIndex((href) => isAt(pathname, href)));
  const tab = ({ href, label, Icon }: (typeof LEFT)[number] | (typeof RIGHT)[number]) => {
    const index = BOTTOM.indexOf(href);
    const active = shown === index;
    return (
      <Link
        key={href}
        href={href}
        onNavigate={go(index, href)}
        aria-label={t(label)}
        aria-current={isAt(pathname, href) ? "page" : undefined}
        className={`relative grid place-items-center rounded-full transition-[color,scale] duration-300 active:scale-90 ${active ? "text-accent" : "text-muted"}`}
      >
        <Icon active={active} />
      </Link>
    );
  };

  // Disembunyikan di ruang chat, karena kolom pesannya ada di dasar layar.
  if (pathname === ROOM) return null;

  return (
    <>
      {/* Isi halaman memudar sebelum menyentuh tepi bawah layar, jadi tidak ada sisa tulisan di celah sekitar menu. */}
      <div aria-hidden="true" style={{ viewTransitionName: "tab-edge" }} className="edge-bottom pointer-events-none fixed inset-x-0 bottom-0 z-9 h-14 md:hidden" />
      <nav aria-label={t("Menu utama")} data-rising={at.rising || undefined} className="fixed inset-x-4 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-10 mx-auto h-16 max-w-md md:hidden">
        <span aria-hidden="true" className="tab-frost pointer-events-none" />
        <span aria-hidden="true" className="tab-shadow pointer-events-none" />
        <span aria-hidden="true" className="tab-glass" />
        <div className="tab-items grid grid-cols-5">
          <span aria-hidden="true" className="tab-track pointer-events-none">
            <TabLens index={shown} count={BOTTOM.length} pending={pending} className="rounded-full" />
          </span>
          {LEFT.map(tab)}
          {/* Langsung membuka kamera di atas halaman ini, tanpa pindah halaman. */}
          <ReceiptScanner icon={<ScanIcon size={38} />} scan={scanReceipt} className="glass-raised touch-light z-1 -mt-[37px] grid h-16 w-16 place-items-center place-self-start justify-self-center rounded-full transition-[scale] duration-300 active:scale-90" />
          {RIGHT.map(tab)}
        </div>
      </nav>
    </>
  );
}
