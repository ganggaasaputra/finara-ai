"use client";

import { CategoryAvatar, CategoryLabel, CheckIcon } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";
import { tr } from "@/lib/i18n/translate";

// Cuplikan aplikasi untuk panel biru onboarding. Semua angka hanya contoh, bukan data asli.

/** Lebar dasar 280px. Diperbesar utuh di layar luas, dan diperkecil di HP pendek supaya tombol Lanjut tetap terlihat. */
function Scene({ children }: { children: React.ReactNode }) {
  return (
    <div aria-hidden="true" className="flex w-[280px] flex-col gap-3 max-md:[@media(min-height:600px)_and_(max-height:700px)]:[zoom:0.8] max-md:[@media(max-height:599px)]:[zoom:0.64] md:[zoom:1.25] xl:[zoom:1.45] 2xl:[zoom:1.7]">
      {children}
    </div>
  );
}

/** Pesan yang diketik pengguna. */
function Bubble({ children }: { children: React.ReactNode }) {
  return <p className="max-w-[85%] self-end rounded-2xl rounded-br-md glass-clear px-4 py-2.5 text-sm font-medium text-hero-ink">{children}</p>;
}

const panel = "glass-sheet rounded-3xl p-4";

/** Satu kalimat berubah menjadi transaksi yang sudah terisi. */
export function TypeScene() {
  const t = useT();
  const rows = [
    [t("Kategori"), t("Makan")],
    [t("Tanggal"), t("Hari ini")],
  ];
  return (
    <Scene>
      <Bubble>{t("makan siang 25 ribu")}</Bubble>
      <div className={panel}>
        <div className="flex items-center gap-3">
          <CategoryAvatar name="Makan" />
          <p className="text-sm font-semibold">{t("Makan siang")}</p>
          <p className="ml-auto font-display text-base font-bold">-Rp25.000</p>
        </div>
        <dl className="mt-4 flex flex-col gap-2.5 border-t border-line pt-3.5 text-xs">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between">
              <dt className="text-muted">{label}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Scene>
  );
}

const ITEMS = [
  { name: tr("Beras 2 kg"), price: "32.000" },
  { name: tr("Telur 1 kg"), price: "29.500" },
  { name: tr("Minyak goreng 1 L"), price: "19.000" },
];

/** Tepi bawah struk yang bergerigi: titik naik turun dari kanan ke kiri. */
const TEETH = 16;
const TORN = {
  clipPath: `polygon(0 0, 100% 0, ${Array.from({ length: TEETH * 2 + 1 }, (_, i) => `${100 - (i * 50) / TEETH}% ${i % 2 ? "100%" : "calc(100% - 6px)"}`).join(", ")})`,
};

/** Struk belanja dan hasil yang terbaca darinya. */
export function ReceiptScene() {
  const t = useT();
  return (
    <Scene>
      <div className="relative pb-9">
        {/* Kertas struk selalu putih, juga di mode gelap. */}
        <div style={TORN} className="w-[208px] bg-white px-4 pb-10 pt-4 text-xs text-[#2a2a2a]">
          <p className="text-center text-sm font-bold">Toko Sejahtera</p>
          <ul className="mt-3 flex flex-col gap-1.5 border-t border-dashed border-[#d0d0d0] pt-3">
            {ITEMS.map(({ name, price }) => (
              <li key={name} className="flex justify-between">
                <span>{t(name)}</span>
                <span>{price}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex justify-between border-t border-dashed border-[#d0d0d0] pt-3 text-sm font-bold">
            <span>Total</span>
            <span>80.500</span>
          </p>
        </div>
        <div className={`absolute bottom-0 right-0 flex items-center gap-3 ${panel} py-3`}>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gain-soft text-gain">
            <CheckIcon width={18} height={18} strokeWidth={2.5} />
          </span>
          <div>
            <p className="text-xs text-muted">{t("Belanja")}</p>
            <p className="font-display text-base font-bold">-Rp80.500</p>
          </div>
        </div>
      </div>
    </Scene>
  );
}

const SPENDING = [
  { name: tr("Makan"), amount: "Rp1.250.000", width: "100%", bar: "bg-accent" },
  { name: tr("Belanja"), amount: "Rp800.000", width: "64%", bar: "bg-accent/45" },
  { name: tr("Transport"), amount: "Rp450.000", width: "36%", bar: "bg-accent/45" },
];

/** Pertanyaan ke asisten dan jawabannya. */
export function AskScene() {
  const t = useT();
  return (
    <Scene>
      <Bubble>{t("Bulan ini paling banyak habis ke mana?")}</Bubble>
      <div className={panel}>
        <p className="text-sm font-semibold">{t("Paling banyak untuk makan.")}</p>
        <ul className="mt-3.5 flex flex-col gap-3 text-xs">
          {SPENDING.map(({ name, amount, width, bar }) => (
            <li key={name}>
              <p className="flex justify-between">
                <span className="text-muted">
                  <CategoryLabel name={name}>{t(name)}</CategoryLabel>
                </span>
                <span className="font-semibold">{amount}</span>
              </p>
              <div className="mt-1.5 h-1.5 rounded-full bg-line">
                <div style={{ width }} className={`h-full rounded-full ${bar}`} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Scene>
  );
}
