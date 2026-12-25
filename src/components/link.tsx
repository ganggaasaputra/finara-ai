// Tautan antar halaman. Pakai ini, bukan "next/link" langsung.
//
// Bawaan next/link mengambil halaman tujuan begitu tautannya terlihat di layar. Semua halaman di sini dirender
// di server per pengguna, jadi satu layar bisa memicu belasan permintaan yang
// menghabiskan jatah CPU hosting, padahal hasilnya hampir tidak mempercepat perpindahan. Jadi prefetch dimatikan kecuali diminta.
// Sebagai gantinya, tautan yang ditekan langsung memberi tanda selama halamannya dimuat.
import NextLink from "next/link";
import type { ComponentProps } from "react";
import { LinkPending } from "./link-pending";

export default function Link({ children, ...props }: ComponentProps<typeof NextLink>) {
  return (
    // Penanda data-* dibaca LinkRescue untuk klik yang terlewat oleh React.
    <NextLink prefetch={false} data-page-link={props.replace ? "replace" : "push"} data-scroll={props.scroll} {...props}>
      {children}
      <LinkPending />
    </NextLink>
  );
}
