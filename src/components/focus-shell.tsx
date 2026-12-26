import type { ReactNode } from "react";
import { FinaraBrand } from "@/components/finara-logo";

/** Latar gelap untuk langkah kamera. Tombol kembali di atasnya ikut menjadi kaca gelap. */
const CAMERA = "bg-[#0b0d17] text-white [--shadow:inset_0_1px_0_rgb(255_255_255/0.3)] [--surface:rgb(255_255_255/0.16)]";
/**
 * Kartu di layar lebar. Separuh kirinya kosong, tempat `FocusArt`.
 * Persen pada padding dihitung dari lebar induknya, karena itu lebar kartunya (56rem) disebut lagi di sana.
 */
const CARD = "md:relative md:my-auto md:min-h-[31rem] md:max-w-4xl md:flex-none md:rounded-[28px] md:bg-surface md:p-10 md:pl-[calc(min(100%,56rem)/2_+_2.5rem)] md:[box-shadow:var(--shadow)]";

/**
 * Kerangka halaman satu langkah di luar menu utama: verifikasi, PIN, sambutan, dan layar terkunci.
 * HP: isinya memenuhi layar. Layar lebar: logo di pojok dan kartu di tengah, gambar di kiri dan isinya di kanan.
 * `camera` mengganti kartunya dengan latar gelap yang lebih lapang.
 */
export function FocusShell({ camera = false, children }: { camera?: boolean; children: ReactNode }) {
  return (
    <main className={`flex min-h-dvh flex-1 flex-col md:p-8 lg:px-12 ${camera ? CAMERA : ""}`}>
      {/* Di langkah kamera layar sedang, logonya sebaris dengan tombol kembali supaya bingkai kameranya tetap muat. */}
      <div className={`max-md:hidden ${camera ? "absolute max-xl:self-center" : "xl:absolute"}`}>
        <FinaraBrand onDark={camera} />
      </div>
      <div className={`mx-auto flex w-full max-w-sm flex-1 flex-col px-6 py-6 ${camera ? "md:max-w-2xl md:py-0" : CARD}`}>{children}</div>
    </main>
  );
}

/** Gambar di `FocusShell`: di atas judul pada HP, mengisi separuh kiri kartu pada layar lebar. */
export function FocusArt({ className, children }: { className: string; children: ReactNode }) {
  return (
    <div className={`${className} md:absolute md:inset-y-3 md:left-3 md:mt-0 md:grid md:w-[calc(50%-0.75rem)] md:place-items-center md:rounded-2xl md:bg-accent-soft md:p-8`}>
      {children}
    </div>
  );
}
