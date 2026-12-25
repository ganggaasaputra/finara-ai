"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * React berhenti menanggapi klik selama beberapa milidetik saat animasi pindah halaman disiapkan.
 * Tautan yang diketuk tepat di celah itu jatuh ke bawaan browser, yaitu memuat ulang seluruh aplikasi.
 * Di sini klik yang terlewat itu diteruskan ke router, jadi perpindahannya tetap halus.
 */
export function LinkRescue() {
  const router = useRouter();
  useEffect(() => {
    // Dipasang di window supaya berjalan setelah React. Klik yang sudah ditangani sudah berstatus defaultPrevented.
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[data-page-link]") : null;
      if (!link || link.origin !== window.location.origin || (link.target && link.target !== "_self")) return;
      e.preventDefault();
      const to = link.pathname + link.search + link.hash;
      const options = { scroll: link.dataset.scroll !== "false" };
      if (link.dataset.pageLink === "replace") router.replace(to, options);
      else router.push(to, options);
    }
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, [router]);
  return null;
}
