import { BackLink } from "./back";

/**
 * Kepala halaman menu utama: tombol kembali dan judul, hanya di HP. Di layar lebar, menu di atas sudah menunjukkan
 * halamannya, jadi judulnya tinggal untuk pembaca layar dan tidak memakan tempat.
 */
export function MobileHeader({ title }: { title: string }) {
  return (
    <header className="relative flex min-h-10 items-center justify-center md:contents">
      <BackLink href="/dashboard" className="absolute left-0 md:hidden" />
      <h1 className="font-display text-lg font-semibold md:sr-only">{title}</h1>
    </header>
  );
}

/** Kepala halaman turunan Profil: panah kembali di kiri, judul di tengah. */
export function PageHeader({ title, className = "" }: { title: string; className?: string }) {
  return (
    <header className={`relative flex min-h-10 items-center justify-center ${className}`}>
      <BackLink href="/account" className="absolute left-0" />
      <h1 className="font-display text-lg font-semibold">{title}</h1>
    </header>
  );
}
