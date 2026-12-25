"use client";

import { useLinkStatus } from "next/link";

/** Penanda tak terlihat selama halaman tujuan tautan ini masih dimuat. globals.css membuat tautannya berdenyut pelan. */
export function LinkPending() {
  return useLinkStatus().pending ? <span data-pending="" hidden /> : null;
}
