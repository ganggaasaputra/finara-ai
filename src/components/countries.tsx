import { tr } from "@/lib/i18n/translate";

// Negara yang bendera-nya sederhana digambar sendiri (emoji bendera tidak tampil di Windows).

export const COUNTRY_CODES = ["ID", "SG", "JP", "TH", "IN", "NL", "DE"] as const;
export type CountryCode = (typeof COUNTRY_CODES)[number];

export const COUNTRIES: Record<CountryCode, string> = {
  ID: tr("Indonesia"),
  SG: tr("Singapura"),
  JP: tr("Jepang"),
  TH: tr("Thailand"),
  IN: tr("India"),
  NL: tr("Belanda"),
  DE: tr("Jerman"),
};

function bands(colors: string[]) {
  const height = 16 / colors.length;
  return colors.map((color, i) => <rect key={i} y={i * height} width="24" height={height} fill={color} />);
}

export function Flag({ code }: { code: CountryCode }) {
  return (
    <svg viewBox="0 0 24 16" width="24" height="16" aria-hidden="true" className="shrink-0 rounded-sm ring-1 ring-line">
      {code === "ID" && bands(["#e31d1a", "#fff"])}
      {code === "SG" && (
        <>
          {bands(["#ed2939", "#fff"])}
          <circle cx="6" cy="4" r="2.6" fill="#fff" />
          <circle cx="7.2" cy="4" r="2.6" fill="#ed2939" />
        </>
      )}
      {code === "JP" && (
        <>
          {bands(["#fff"])}
          <circle cx="12" cy="8" r="4.5" fill="#bc002d" />
        </>
      )}
      {code === "TH" && bands(["#a51931", "#fff", "#2d2a4a", "#2d2a4a", "#fff", "#a51931"])}
      {code === "IN" && (
        <>
          {bands(["#ff9933", "#fff", "#138808"])}
          <circle cx="12" cy="8" r="2" fill="none" stroke="#000080" />
        </>
      )}
      {code === "NL" && bands(["#ae1c28", "#fff", "#21468b"])}
      {code === "DE" && bands(["#000", "#dd0000", "#ffce00"])}
    </svg>
  );
}
