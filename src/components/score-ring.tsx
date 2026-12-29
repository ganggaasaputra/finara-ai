// Pengukur skor 0-100: lingkaran tiga perempat yang terisi saat muncul. Warnanya mengikuti teks di sekitarnya.

const R = 52;
const LENGTH = 2 * Math.PI * R * 0.75;

export function ScoreRing({ score, size, label, className = "" }: { score: number; size: number; label: string; className?: string }) {
  const arc = { fill: "none", stroke: "currentColor", strokeLinecap: "round" as const, transform: "rotate(135 64 64)" };
  return (
    <span role="img" aria-label={label} className={`relative grid shrink-0 place-items-center ${className}`} style={{ width: size, height: size }}>
      <svg aria-hidden="true" viewBox="0 0 128 128" width={size} height={size} className="absolute inset-0">
        <circle cx="64" cy="64" r={R} strokeWidth="11" strokeDasharray={`${LENGTH} 999`} opacity="0.22" {...arc} />
        {score > 0 && <circle cx="64" cy="64" r={R} strokeWidth="11" strokeDasharray={`${(score / 100) * LENGTH} 999`} className="ring-grow" {...arc} />}
      </svg>
      <span aria-hidden="true" className="relative font-display font-semibold leading-none tabular-nums" style={{ fontSize: size * 0.3 }}>
        {score}
      </span>
    </span>
  );
}
