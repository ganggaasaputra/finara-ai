// Logo Finara AI. Gambar ada di public/logo/finara-mark.png (latar transparan).
// Dipakai di splash, kerangka login/daftar, dan kepala halaman aplikasi.
import Image from "next/image";

const RATIO = 284 / 360; // lebar / tinggi berkas finara-mark.png

/** Huruf F dengan panah naik dan jalur data. Ukuran = tinggi dalam piksel. */
export function FinaraMark({ height = 34, className }: { height?: number; className?: string }) {
  return (
    <Image
      src="/logo/finara-mark.png"
      alt=""
      width={Math.round(height * RATIO)}
      height={height}
      priority
      unoptimized
      draggable={false}
      className={className}
    />
  );
}

/**
 * Logo + nama. Di latar terang/gelap biasa, logo tampil langsung dan namanya mengikuti tema.
 * Di latar biru (`onDark`), logo ditaruh di kotak putih supaya gradasi birunya tetap terbaca.
 */
export function FinaraBrand({ onDark = false }: { onDark?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      {onDark ? (
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-white">
          <FinaraMark height={26} />
        </span>
      ) : (
        <FinaraMark height={34} />
      )}
      <span className="font-display text-lg font-bold tracking-tight">
        Finara <span className={onDark ? "text-hero-sub" : "text-accent"}>AI</span>
      </span>
    </div>
  );
}
