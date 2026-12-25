import Image from "next/image";

/** Gambar robot asisten Finara AI. Hanya hiasan, jadi tanpa teks pengganti. */
export function FinaraBot({ size = 32, className = "", priority }: { size?: number; className?: string; priority?: boolean }) {
  return <Image src="/logo/finara-bot.webp" alt="" width={size} height={size} priority={priority} unoptimized draggable={false} className={`shrink-0 ${className}`} />;
}
