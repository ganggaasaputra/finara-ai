// Layar pembuka. Murni CSS: hilang sendiri, tidak butuh JavaScript untuk menutup.
// Logonya digambar sebagai SVG (bukan berkas gambar), jadi langsung ada saat halaman pertama tampil
// dan tiap bagiannya bisa muncul mengikuti arah goresannya: batang F naik, lalu melesat ke ujung panah.

// Bentuk dari public/logo/finara-mark.png, dalam skala 710 x 900.
const LOWER = "M0 900V658A182 182 0 0 1 182 476H477A156 156 0 0 1 322 632H158V745A155 155 0 0 1 0 900Z";
const UPPER =
  "M0 555V330A180 178 0 0 1 180 152H456C430 194 385 230 320 230H365C405 230 442 213 475 180L560 95 521 57 710 0 660 193 620 152 524 248C484 288 438 307 388 307H193A35 38 0 0 0 158 345V448C92 457 36 495 0 555Z";

// Goresan tebal yang membuka bentuk di atas dari pangkal ke ujung.
const LOWER_STROKE = "M79 900V690Q79 554 215 554H490";
const UPPER_STROKE = "M79 570V360Q79 230 210 230H380Q455 230 510 175L712 -27";

export function Splash() {
  return (
    <div aria-hidden="true" className="splash">
      <div className="splash-brand flex flex-col items-center">
        <svg viewBox="0 0 710 900" className="h-28 w-auto overflow-visible md:h-32" fill="none" stroke="#fff">
          <mask id="splash-lower" maskUnits="userSpaceOnUse" x="-10" y="-10" width="730" height="920">
            <path d={LOWER_STROKE} pathLength={1} strokeWidth="260" className="splash-draw" />
          </mask>
          <mask id="splash-upper" maskUnits="userSpaceOnUse" x="-10" y="-10" width="730" height="920">
            <path d={UPPER_STROKE} pathLength={1} strokeWidth="290" className="splash-draw" style={{ animationDelay: "0.2s" }} />
          </mask>
          <path d={LOWER} fill="#fff" stroke="none" mask="url(#splash-lower)" />
          <path d={UPPER} fill="#fff" stroke="none" mask="url(#splash-upper)" />

          {/* Jalur data: titik awal, garis, lalu titik ujung. */}
          <g strokeWidth="20">
            <circle cx="257" cy="392" r="30" className="splash-node" style={{ animationDelay: "0.55s" }} />
            <path d="M297 392H465Q495 392 517 370L574 313" pathLength={1} className="splash-line" />
            <circle cx="602" cy="285" r="30" className="splash-node" style={{ animationDelay: "0.9s" }} />
          </g>
        </svg>

        {/* Nama naik dari balik garis tak terlihat, bukan sekadar memudar. */}
        <p className="mt-7 overflow-hidden font-display text-[1.75rem] font-semibold leading-tight tracking-tight text-white md:text-3xl">
          <span className="splash-name block">Finara AI</span>
        </p>
        <p className="splash-tagline mt-1 text-sm text-hero-sub">Financial Intelligence</p>
      </div>
    </div>
  );
}
