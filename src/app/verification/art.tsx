// Ilustrasi garis buatan sendiri, senada dengan onboarding.

const BLUE = "var(--accent)";
const PAPER = "var(--surface-solid)";

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 280 220"
      className="h-auto w-full max-w-64 md:max-w-80"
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

export function ScanArt() {
  return (
    <Frame>
      <rect x="34" y="66" width="78" height="52" rx="6" fill={PAPER} />
      <rect x="44" y="78" width="18" height="18" rx="2" fill="var(--secondary)" />
      <path d="M70 80h32M70 90h24M44 106h56" />
      <rect x="128" y="32" width="86" height="152" rx="16" fill={PAPER} />
      <path d="M154 46h34" />
      <path d="M146 78v-10h12M196 78v-10h-12M146 138v10h12M196 138v10h-12" stroke={BLUE} strokeWidth="4" />
      <path d="M214 120c16 8 24 26 22 46M128 150c-8 6-10 16-6 26" />
      <path d="M58 204c48 8 120 8 166-2" stroke={BLUE} strokeWidth="4" />
    </Frame>
  );
}

export function SelfieArt() {
  return (
    <Frame>
      <path d="M62 62V40h24M218 62V40h-24M62 156v22h24M218 156v22h-24" strokeWidth="4" />
      <circle cx="146" cy="92" r="32" fill={PAPER} />
      <path d="M115 84c14 2 32-6 40-20 6 14 14 18 23 20" />
      <path d="M94 188c6-38 30-52 52-52s46 14 52 52" />
      <rect x="66" y="112" width="30" height="54" rx="7" fill={PAPER} />
      <circle cx="212" cy="46" r="22" fill={BLUE} stroke="none" />
      <path d="M202 46l7 7 13-14" stroke="#fff" strokeWidth="4" />
      <path d="M60 208c48 8 124 8 168-2" stroke={BLUE} strokeWidth="4" />
    </Frame>
  );
}

/** HP dengan empat titik PIN dan gembok, untuk layar buat PIN dan layar terkunci. */
export function PinArt() {
  return (
    <Frame>
      <rect x="64" y="24" width="100" height="172" rx="18" fill={PAPER} />
      <path d="M100 38h28" />
      <g fill={BLUE} stroke="none">
        <circle cx="87" cy="68" r="6" />
        <circle cx="105" cy="68" r="6" />
        <circle cx="123" cy="68" r="6" />
      </g>
      <circle cx="141" cy="68" r="5" />
      <path d="M88 100h4M112 100h4M136 100h4M88 126h4M112 126h4M136 126h4M88 152h4M112 152h4M136 152h4M112 178h4" strokeWidth="6" />
      <path d="M182 112V96a20 20 0 0 1 40 0v16" strokeWidth="5" />
      <rect x="168" y="110" width="68" height="56" rx="13" fill="var(--secondary)" />
      <circle cx="202" cy="133" r="6" fill={PAPER} />
      <path d="M202 139v10" />
      <path d="M52 208c48 8 130 8 178-2" stroke={BLUE} strokeWidth="4" />
    </Frame>
  );
}

export function SetupArt() {
  return (
    <Frame>
      <rect x="90" y="24" width="100" height="172" rx="18" fill={PAPER} />
      <circle cx="140" cy="68" r="22" />
      <circle cx="140" cy="62" r="7" fill={BLUE} stroke="none" />
      <path d="M126 82c4-12 24-12 28 0" />
      <path d="M112 108h56M112 130h56M112 150h34" />
      <circle cx="80" cy="150" r="20" fill={PAPER} stroke={BLUE} strokeWidth="7" strokeDasharray="8 8" />
      <circle cx="206" cy="92" r="11" fill="var(--secondary)" />
      <path d="M56 208c48 8 124 8 168-2" stroke={BLUE} strokeWidth="4" />
    </Frame>
  );
}
