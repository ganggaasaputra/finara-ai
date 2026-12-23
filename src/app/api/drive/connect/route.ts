import { NextResponse } from "next/server";
import { getUserOrNull } from "@/lib/auth";
import { driveAuthUrl, driveConfigured } from "@/lib/google-drive";

// Mulai menyambungkan Google Drive: simpan kode acak (state) di cookie, lalu kirim pengguna ke halaman izin Google.
//   GET /api/drive/connect

export async function GET(request: Request) {
  const url = new URL(request.url);
  const user = await getUserOrNull();
  if (!user) return NextResponse.redirect(new URL("/login", url.origin));
  if (!driveConfigured()) return NextResponse.redirect(new URL("/account?drive=unavailable", url.origin));

  const state = crypto.randomUUID();
  const res = NextResponse.redirect(driveAuthUrl(url.origin, state));
  res.cookies.set("drive_state", state, {
    httpOnly: true,
    secure: url.protocol === "https:",
    // Lax: cookie ikut terkirim saat Google mengarahkan balik ke callback.
    sameSite: "lax",
    path: "/api/drive",
    maxAge: 600,
  });
  return res;
}
