// Tautan antar halaman. Pakai ini, bukan "next/link" langsung.
//
// Bawaan next/link mengambil halaman tujuan begitu tautannya terlihat di layar. Semua halaman di sini dirender
// di server per pengguna, jadi satu layar bisa memicu belasan permintaan yang
// menghabiskan jatah CPU hosting, padahal hasilnya hampir tidak mempercepat perpindahan. Jadi prefetch dimatikan kecuali diminta.
import NextLink from "next/link";
import type { ComponentProps } from "react";

export default function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={false} {...props} />;
}
