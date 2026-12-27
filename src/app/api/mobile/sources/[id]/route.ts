import { archiveSource } from "@/lib/finance/source-store";
import { mobileRoute, reply } from "@/lib/mobile-api";

// Sembunyikan sumber dana dari pilihan. Transaksi yang sudah memakainya tetap ada.
//   DELETE /api/mobile/sources/<id>

export const DELETE = mobileRoute(async ({ user, id }) => {
  await archiveSource(user.id, id);
  return reply({});
});
