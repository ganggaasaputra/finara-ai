import type { ReactNode } from "react";
import { BackHistory } from "./back";

/**
 * Kepala halaman fitur seperti Budget, Target, dan Skor. Halamannya dibuka dari beberapa tempat, jadi panahnya kembali
 * ke halaman sebelumnya. Judul di tengah pada HP, dan di samping panah pada layar lebar. `children` = tombol di kanan.
 */
export function FeatureHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="relative flex min-h-10 items-center justify-center md:justify-start md:gap-3">
      <BackHistory className="absolute left-0 md:static" />
      <h1 className="font-display text-lg font-semibold md:text-2xl md:font-bold">{title}</h1>
      {children && <div className="absolute right-0 flex items-center gap-2 md:static md:ml-auto">{children}</div>}
    </header>
  );
}
