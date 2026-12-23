import { BackLink } from "./back";

/** Kepala halaman turunan Profil: panah kembali di kiri, judul di tengah. */
export function PageHeader({ title, className = "" }: { title: string; className?: string }) {
  return (
    <header className={`relative flex items-center justify-center ${className}`}>
      <BackLink href="/account" className="absolute left-0" />
      <h1 className="font-display text-lg font-semibold">{title}</h1>
    </header>
  );
}
