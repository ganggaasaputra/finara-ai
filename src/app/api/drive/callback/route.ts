import { NextResponse } from "next/server";
import { getUserOrNull } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { driveConfigured, encryptToken, exchangeCode, googleEmail } from "@/lib/google-drive";

// Tujuan balik dari Google setelah pengguna memberi atau menolak izin.
//   GET /api/drive/callback?code=...&state=...

export async function GET(request: Request) {
  const url = new URL(request.url);
  const back = (status: string) => {
    const res = NextResponse.redirect(new URL(`/account?drive=${status}`, url.origin));
    res.cookies.delete({ name: "drive_state", path: "/api/drive" });
    return res;
  };

  const user = await getUserOrNull();
  if (!user) return NextResponse.redirect(new URL("/login", url.origin));
  if (!driveConfigured()) return back("unavailable");
  if (url.searchParams.get("error")) return back("denied");

  // state harus sama dengan yang disimpan di cookie saat memulai, supaya callback tidak bisa dipicu pihak lain.
  const expected = request.headers.get("cookie")?.match(/(?:^|;\s*)drive_state=([^;]+)/)?.[1];
  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  if (!expected || !state || state !== expected || !code) return back("failed");

  const tokens = await exchangeCode(code, url.origin);
  if (!tokens.ok) return back(tokens.problem === "noPermission" ? "unticked" : "failed");
  const email = await googleEmail(tokens.accessToken);

  const db = getDb();
  try {
    const refreshToken = await encryptToken(tokens.refreshToken);
    await db.driveLink.upsert({
      where: { userId: user.id },
      // Sambungan baru memakai file backup baru, jadi fileId lama dikosongkan.
      create: { userId: user.id, refreshToken, googleEmail: email },
      update: { refreshToken, googleEmail: email, fileId: null, lastBackupAt: null },
    });
  } catch (e) {
    console.error("drive callback error", e);
    return back("failed");
  }
  return back("connected");
}
