import { cache } from "react";
import { redirect } from "next/navigation";
import { hasPin, inRecovery, isLocked } from "@/lib/pin-lock";
import { createSupabaseServer } from "@/lib/supabase/server";

/** Nama tampilan: nama yang diisi saat daftar (atau nama akun Google), kalau tidak ada pakai bagian depan email. */
export function displayName(user: { email?: string; user_metadata?: Record<string, unknown> }) {
  const meta = user.user_metadata ?? {};
  const name = [meta.full_name, meta.name].find((v): v is string => typeof v === "string" && v.trim() !== "");
  return name?.trim() || (user.email ?? "").split("@")[0];
}

/**
 * User yang sudah masuk, tanpa memeriksa kunci PIN. Hanya untuk layar kunci;
 * halaman dan aksi lain harus memakai requireUser.
 */
export const requireSession = cache(async () => {
  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  return {
    id: data.user.id,
    email: data.user.email ?? "",
    name: displayName(data.user),
    lastSignInAt: data.user.last_sign_in_at ?? "",
  };
});

/**
 * Ambil user dari sesi (diverifikasi ke Supabase). Redirect ke /login bila belum masuk, ke /lock bila terkunci.
 * Layout dan halaman sama-sama memanggilnya; cache() membuat pemeriksaannya cukup sekali per permintaan.
 */
export const requireUser = cache(async () => {
  const user = await requireSession();
  if (await isLocked(user.id, user.lastSignInAt)) redirect("/lock");
  return user;
});

/**
 * Untuk mengganti password: tidak terkunci PIN, atau baru saja membuka link "lupa password" dari emailnya sendiri.
 * `needsPin` berarti user punya PIN dan tidak datang dari link itu, jadi PIN-nya wajib diperiksa dulu.
 */
export async function requirePasswordChange() {
  const user = await requireSession();
  const locked = await isLocked(user.id, user.lastSignInAt);
  const proven = await inRecovery(user.id);
  if (locked && !proven) redirect("/lock");
  return { ...user, needsPin: !proven && (await hasPin(user.id)) };
}

/** Versi untuk Route Handler: kembalikan null, bukan redirect. */
export async function getUserOrNull() {
  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getUser();
  if (!data.user || (await isLocked(data.user.id, data.user.last_sign_in_at ?? ""))) return null;
  return { id: data.user.id, email: data.user.email ?? "" };
}
