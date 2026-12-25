import type { cookies } from "next/headers";

// Pesan sekali tampil setelah sebuah aksi pindah halaman, misalnya "Setoran tercatat."
// Disimpan di cookie, bukan di alamat: teks di alamat bisa dikarang orang lain lewat link palsu.

export type Flash = { tone: "success" | "error"; text: string; at: number };

export const FLASH_COOKIE = "flash";
const MAX_AGE_SECONDS = 30;

type CookieStore = Awaited<ReturnType<typeof cookies>>;

/** Dipanggil dari Server Action, sebelum redirect. */
export function setFlash(store: CookieStore, result: { ok?: string; error?: string }) {
  const flash: Flash = { tone: result.error ? "error" : "success", text: result.error ?? result.ok ?? "", at: Date.now() };
  // Tanpa httpOnly, karena <FlashAlert> menghapusnya begitu pesannya tampil. Isinya hanya kalimat pemberitahuan.
  store.set(FLASH_COOKIE, JSON.stringify(flash), {
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export function readFlash(store: CookieStore): Flash | null {
  try {
    const { tone, text, at } = JSON.parse(store.get(FLASH_COOKIE)?.value ?? "null") as Flash;
    if (typeof text !== "string" || !text || typeof at !== "number") return null;
    return { tone: tone === "error" ? "error" : "success", text, at };
  } catch {
    return null;
  }
}
