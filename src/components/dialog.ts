import type { MouseEvent } from "react";

/** Menutup dialog bila yang diketuk latar gelap di luarnya, bukan jarak kosong di tepi dalam kotaknya. */
export function closeOnBackdrop(e: MouseEvent<HTMLDialogElement>) {
  const dialog = e.currentTarget;
  if (e.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
}
