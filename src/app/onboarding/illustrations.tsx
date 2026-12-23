// Ilustrasi garis buatan sendiri, bergaya sketsa: garis warna teks, aksen biru, kilau kuning.

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 280 240"
      className="h-auto w-full max-w-[280px]"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const BLUE = "var(--ob-blue)";
const YELLOW = "var(--secondary)";
const PAPER = "var(--ob-bg)";

function Sparkle({ x, y }: { x: number; y: number }) {
  return (
    <path
      d={`M${x} ${y - 8}c1 5 3 7 8 8-5 1-7 3-8 8-1-5-3-7-8-8 5-1 7-3 8-8Z`}
      fill={YELLOW}
      stroke="none"
    />
  );
}

/** Catat dengan kalimat: gelembung pesan jadi baris transaksi. */
export function TypeArt() {
  return (
    <Frame>
      <path d="M50 46c40-6 112-5 150 0 9 2 13 8 13 18v22c0 11-6 17-17 17H98l-27 21 5-22c-22-1-35-6-36-18V66c0-12 3-18 10-20Z" fill={PAPER} />
      <path d="M66 66h92M66 84h60" />
      <rect x="84" y="140" width="160" height="62" rx="14" fill={PAPER} />
      <circle cx="115" cy="171" r="15" fill={BLUE} stroke="none" />
      <path d="M109 165v5c0 4 12 4 12 0v-5M115 173v9" stroke="#fff" />
      <path d="M142 162h56M142 180h34M214 171h14" />
      <path d="M229 120c8 4 12 10 13 18M244 150l-3-12-9 8" stroke={BLUE} />
      <Sparkle x={240} y={52} />
      <Sparkle x={46} y={164} />
      <path d="M60 216c50 7 130 8 186-2" stroke={BLUE} strokeWidth="4" />
    </Frame>
  );
}

/** Buat akun: koin dan kartu profil yang bertumpuk. */
export function WelcomeArt() {
  return (
    <Frame>
      <rect x="112" y="40" width="96" height="66" rx="9" fill={PAPER} transform="rotate(-14 160 73)" />
      <rect x="130" y="70" width="100" height="70" rx="9" fill={PAPER} transform="rotate(-6 180 105)" />
      <rect x="146" y="106" width="104" height="92" rx="10" fill={PAPER} />
      <circle cx="198" cy="130" r="13" />
      <path d="M190 137c3-6 13-6 16 0" />
      <path d="M168 158h60M168 176h60" stroke={BLUE} strokeWidth="9" />
      <circle cx="96" cy="72" r="22" fill={PAPER} />
      <path d="M96 60v24M103 65c-3-4-14-4-14 2s14 4 14 10-11 6-15 2" />
      <circle cx="62" cy="118" r="16" fill={PAPER} />
      <circle cx="42" cy="158" r="11" fill={PAPER} />
      <ellipse cx="34" cy="196" rx="10" ry="4" />
      <Sparkle x={244} y={60} />
      <Sparkle x={104} y={150} />
      <path d="M130 218c34 5 86 5 122-2" stroke={BLUE} strokeWidth="4" />
    </Frame>
  );
}

/** Foto struk: struk, ponsel, dan kaca pembesar. */
export function ReceiptArt() {
  return (
    <Frame>
      <path d="M78 34h92v162l-11-9-12 9-11-9-12 9-12-9-11 9-12-9-11 9Z" fill={PAPER} />
      <path d="M96 60h56M96 80h38M146 80h8M96 100h30M146 100h8M96 120h42M146 120h8" />
      <path d="M96 144h58" stroke={BLUE} strokeWidth="4" />
      <rect x="28" y="120" width="86" height="54" rx="9" fill={PAPER} transform="rotate(-10 71 147)" />
      <path d="M31 141l84-15" stroke={BLUE} strokeWidth="8" />
      <circle cx="190" cy="140" r="34" fill={PAPER} />
      <path d="M215 165l28 30" strokeWidth="9" />
      <path d="M176 141l10 10 18-22" stroke={BLUE} strokeWidth="4" />
      <Sparkle x={208} y={58} />
      <Sparkle x={48} y={78} />
      <path d="M48 214c56 8 136 8 190-2" stroke={BLUE} strokeWidth="4" />
    </Frame>
  );
}

/** Tanya asisten: grafik batang dan gelembung tanya. */
export function AskArt() {
  return (
    <Frame>
      <rect x="78" y="38" width="118" height="172" rx="20" fill={PAPER} />
      <path d="M118 52h38" />
      <path d="M96 176h82" />
      <rect x="103" y="138" width="14" height="38" rx="4" />
      <rect x="131" y="112" width="14" height="64" rx="4" fill={BLUE} stroke={BLUE} />
      <rect x="159" y="126" width="14" height="50" rx="4" />
      <path d="M180 58h52c8 0 12 5 12 13v24c0 8-4 12-12 12h-22l-18 16 3-16h-15c-8 0-12-4-12-12V71c0-8 4-13 12-13Z" fill={PAPER} />
      <path d="M198 76c2-9 19-9 19 1 0 7-9 6-9 14M208 99v.5" stroke={BLUE} strokeWidth="3" />
      <circle cx="56" cy="160" r="24" fill={PAPER} />
      <path d="M56 148v24M63 153c-3-4-14-4-14 2s14 4 14 10-11 6-15 2" stroke={BLUE} />
      <Sparkle x={52} y={70} />
      <Sparkle x={232} y={176} />
      <path d="M46 218c54 8 134 8 188-2" stroke={BLUE} strokeWidth="4" />
    </Frame>
  );
}
