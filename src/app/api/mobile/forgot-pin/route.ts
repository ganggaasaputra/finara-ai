import { mobileRoute, reply } from "@/lib/mobile-api";
import { forgetPin } from "@/lib/pin-lock";

// Lupa PIN dari aplikasi HP. Setelah ini aplikasinya keluar, dan PIN lama dihapus begitu pengguna masuk lagi dengan password.
//   POST /api/mobile/forgot-pin

export const POST = mobileRoute(
  async ({ user }) => {
    await forgetPin(user.id, user.lastSignInAt);
    return reply({ ok: true });
  },
  { beforePin: true },
);
